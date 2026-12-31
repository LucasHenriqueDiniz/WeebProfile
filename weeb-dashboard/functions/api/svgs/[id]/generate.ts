import type { PagesFunction } from "@cloudflare/workers-types"
import type { CloudflareEnv } from "../../_shared/auth"
import { getAuthUserId, unauthorized, notFound, serverError } from "../../_shared/auth"
import { getDb } from "../../_shared/db"
import { claimGenerationSlot } from "../../_shared/generation-rate-limit"
import { publishGeneratedSvg } from "../../_shared/publish-svg"
import { nextNightFrom } from "../../_shared/regeneration-schedule"
import { assertGenerationSucceeded } from "../../_shared/svg-generation-validation"
import { svgs } from "../../../../lib/db/schema"
import { STUCK_GENERATION_MINUTES } from "../../../../lib/utils/stuck-generation"
import { eq, and } from "drizzle-orm"
import {
  generateSvgViaService,
  convertSvgToPluginsConfig,
  getTerminalConfigs,
  tilesFromResult,
  narrowFromResult,
  DB_UNREACHABLE_CODE,
} from "../../_shared/svg-generation"

/**
 * POST /api/svgs/[id]/generate - Trigger SVG generation
 */
export const onRequestPost: PagesFunction<CloudflareEnv> = async ({ request, env, params }) => {
  try {
    const userId = await getAuthUserId(request, env)
    if (!userId) return unauthorized()

    const id = params.id as string
    const db = getDb(env)

    let force = false
    try {
      const body = (await request.clone().json()) as any
      force = body.force === true
    } catch {
      // ignore â€” force remains false
    }

    const [svg] = await db
      .select()
      .from(svgs)
      .where(and(eq(svgs.id, id), eq(svgs.userId, userId)))
      .limit(1)

    if (!svg) return notFound("SVG")

    // Reset an SVG whose generation was cut off
    let currentSvg: typeof svg = svg
    if (svg.status === "generating" && svg.updatedAt) {
      const minutesSinceUpdate = (Date.now() - new Date(svg.updatedAt).getTime()) / (1000 * 60)
      if (minutesSinceUpdate > STUCK_GENERATION_MINUTES) {
        const [updatedSvg] = await db
          .update(svgs)
          .set({
            status: "pending",
            lastError: `Generation interrupted (stuck in generating for ${Math.ceil(minutesSinceUpdate)} minutes)`,
          })
          .where(eq(svgs.id, id))
          .returning()
        if (updatedSvg) currentSvg = updatedSvg
      }
    }

    // Cooldown check (20 minutes), unless forced
    const COOLDOWN_MINUTES = 20
    if (!force && currentSvg.lastGeneratedAt) {
      const minutesSinceLastGeneration = (Date.now() - new Date(currentSvg.lastGeneratedAt).getTime()) / (1000 * 60)
      if (minutesSinceLastGeneration < COOLDOWN_MINUTES) {
        const remainingMinutes = Math.ceil(COOLDOWN_MINUTES - minutesSinceLastGeneration)
        return Response.json(
          {
            error: "Cooldown active",
            message: `Please wait ${remainingMinutes} minute(s) before generating again. Use "Force Generate" to skip the cooldown.`,
            remainingMinutes,
            cooldownMinutes: COOLDOWN_MINUTES,
          },
          { status: 429 }
        )
      }
    }

    // After the cooldown, so a request the cooldown refuses does not use up the slot.
    const slot = await claimGenerationSlot(db, userId, new Date())
    if (!slot.claimed) {
      return Response.json(
        {
          error: "Too many generations",
          code: "GENERATION_RATE_LIMITED",
          message: `Please wait ${slot.retryAfterSeconds} second(s) before generating again.`,
          retryAfterSeconds: slot.retryAfterSeconds,
        },
        { status: 429, headers: { "Retry-After": String(slot.retryAfterSeconds) } }
      )
    }

    await db.update(svgs).set({ status: "generating", forceRegenerate: force }).where(eq(svgs.id, id))

    try {
      const { plugins, pluginsOrder } = convertSvgToPluginsConfig(currentSvg as any)

      const uiConfig =
        (typeof (currentSvg as any).uiConfig === "string"
          ? JSON.parse((currentSvg as any).uiConfig)
          : (currentSvg as any).uiConfig) || {}
      const terminalConfigs = getTerminalConfigs(uiConfig)

      const requestConfig = {
        style: currentSvg.style || "default",
        size: currentSvg.size || "half",
        plugins,
        pluginsOrder,
        customCss: currentSvg.customCss || undefined,
        theme: currentSvg.theme || undefined,
        hideTerminalEmojis: terminalConfigs.hideTerminalEmojis,
        hideTerminalHeader: terminalConfigs.hideTerminalHeader,
        hideTerminalCommand: terminalConfigs.hideTerminalCommand,
        fontFamily: terminalConfigs.fontFamily,
        terminalHeaderText: terminalConfigs.terminalHeaderText || undefined,
        colorMode: terminalConfigs.colorMode,
        animations: terminalConfigs.animations,
        customThemeColors: uiConfig.customThemeColors || undefined,
        userId,
        mock: false,
        // One SVG per site of the websites plugin, for the README snippet that links each.
        tiles: true,
      }

      const result = (await generateSvgViaService(requestConfig, env)) as any
      const svgContent = result.svg

      // Same gate the cron uses -- a manual click must not publish a degraded SVG
      // (one with a <PluginError> section) over a previously-valid stored version.
      assertGenerationSucceeded(result)

      const now = new Date()
      const updatedSvg = await publishGeneratedSvg(
        env,
        db,
        id,
        svgContent,
        {
          status: "completed",
          lastGeneratedAt: now.toISOString(),
          nextRegenerationAt: nextNightFrom(now),
          forceRegenerate: false,
          // As the cron does: the card works again, so the page stops showing the old
          // error, and the next nightly failure backs off from one night, not from the
          // count of failures this generation just ended.
          failCount: 0,
          lastError: null,
        },
        tilesFromResult(result),
        narrowFromResult(result)
      )
      // Deleted while it was being generated; publishGeneratedSvg took the image down.
      if (!updatedSvg) return notFound("SVG")

      return Response.json({ success: true, svg: updatedSvg })
    } catch (error: any) {
      await db
        .update(svgs)
        .set({ status: "failed", lastError: error?.message || "Unknown error" })
        .where(eq(svgs.id, id))

      const errorMessage = error instanceof Error ? error.message : String(error)
      const isTimeout =
        errorMessage.includes("Vercel Runtime Timeout") ||
        errorMessage.includes("Task timed out after") ||
        errorMessage.includes("Function execution exceeded") ||
        (error?.code === "ETIMEDOUT" && errorMessage.includes("timeout"))

      if (isTimeout) {
        return Response.json(
          {
            error: "Service starting up",
            code: "TIMEOUT",
            message: "The generation service is waking up. Please wait a few seconds and try again.",
            retryable: true,
          },
          { status: 503 }
        )
      }

      if (error?.code === "MISSING_REQUIRED_SECRETS" || error?.error === "MISSING_REQUIRED_CONFIG") {
        return Response.json(
          {
            error: "MISSING_REQUIRED_CONFIG",
            code: "MISSING_REQUIRED_SECRETS",
            message: error.message || "Missing required secrets or fields for enabled plugins",
            missing: error.missing || [],
          },
          { status: 400 }
        )
      }

      if (error?.code === DB_UNREACHABLE_CODE) {
        return Response.json(
          {
            error: "Database unreachable",
            code: error.code,
            message: error.message || "Generator could not reach the database.",
            details: error.details,
          },
          { status: 503 }
        )
      }

      return Response.json({ error: "Failed to generate SVG", message: errorMessage }, { status: 500 })
    }
  } catch (e) {
    return serverError(e)
  }
}
