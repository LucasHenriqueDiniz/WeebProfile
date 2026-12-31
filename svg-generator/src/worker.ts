/**
 * Cloudflare Worker entry point for the SVG Generator
 *
 * Receives a generation request, fetches the user's secrets from D1
 * (via the `DB` binding) when a `userId` is provided, renders the
 * plugins to a static SVG and returns it as JSON.
 *
 * Local dev: `pnpm dev` (wrangler dev)
 * Deploy:    `pnpm deploy` (wrangler deploy)
 */

import type {
  BrowserRun,
  D1Database,
  ExecutionContext,
  Fetcher,
  R2Bucket,
  ScheduledController,
} from "@cloudflare/workers-types"
import { generateSvg, validateConfig, normalizeConfig } from "./index.js"
import { sanitizeConfig, sanitizeEssentialConfigs } from "./utils/sanitize.js"
import { getUserEssentialConfigs, SecretsUnreadableError } from "./db/essential-configs.js"
import { validateRequiredConfig } from "./validation/validate-required-config.js"
import { log, hashUserId } from "./utils/log.js"
import { withAppCredentials, previewCredentials } from "./db/app-credentials.js"
import { makeSiteScreenshot } from "./screenshots/site-screenshot.js"
import { makePluginCache } from "./cache/plugin-cache.js"
import { isAutoColorMode, sanitizeCustomThemeColors } from "@weeb/weeb-plugins/themes/theme-utils"

export interface Env {
  DB: D1Database
  JIKAN_EDGE: Fetcher
  CRON_SECRET?: string
  DASHBOARD_URL?: string
  JIKAN_EDGE_BASE_URL?: string
  // Required: getUserEssentialConfigs refuses to read plugin_secrets without it
  // rather than falling back to treating the stored column as plain text.
  SECRETS_ENCRYPTION_KEY: string
  // Application-owned provider credential -- see db/app-credentials.ts. Optional
  // so a deployment without it simply has no Steam data rather than failing.
  STEAM_API_KEY?: string
  // Battle.net client for WoW Forever (client credentials), same model as STEAM_API_KEY.
  BATTLENET_CLIENT_ID?: string
  BATTLENET_CLIENT_SECRET?: string
  // Riot API key for League of Legends, same model as STEAM_API_KEY.
  RIOT_API_KEY?: string
  // Read-only token used only for public previews -- see previewCredentials in
  // db/app-credentials.ts. Without it a GitHub preview reports the PAT as missing.
  GITHUB_PREVIEW_TOKEN?: string
  // Screenshots for the websites plugin (screenshots/site-screenshot.ts). Without
  // either, a site set to "screenshot" shows its preview image.
  BROWSER?: BrowserRun
  SCREENSHOTS?: R2Bucket
}

interface GenerateRequest {
  style?: string
  size?: string
  plugins?: Record<string, { enabled?: boolean; [key: string]: any } | undefined>
  pluginsOrder?: string[]
  customCss?: string
  theme?: string
  terminalTheme?: string
  defaultTheme?: string
  hideTerminalEmojis?: boolean
  hideTerminalHeader?: boolean
  fontFamily?: string
  terminalHeaderText?: string
  primaryColor?: string
  colorMode?: string
  customThemeColors?: Record<string, string>
  animations?: boolean
  dev?: boolean
  mock?: boolean
  userId?: string
  essentialConfigs?: Record<string, any>
  debug?: boolean
  // A visitor's card on the landing page (weeb-dashboard/functions/api/preview.ts):
  // no user, so no secrets are read, and no debug or mock output.
  preview?: boolean
  // Also answer each item of the plugins that have tiles as its own SVG (generator/tiles.tsx).
  tiles?: boolean
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  })
}

async function handleGenerate(request: Request, env: Env): Promise<Response> {
  let requestData: GenerateRequest

  // The plugin package owns URL construction while the Worker owns transport.
  // In production this prevents a public workers.dev hop between Workers.
  const runtime = globalThis as typeof globalThis & {
    __weebJikanEdgeFetcher?: Fetcher
    __weebRequireJikanEdgeBinding?: boolean
    __weebSiteScreenshot?: (url: string) => Promise<string | null>
    __weebPluginCache?: ReturnType<typeof makePluginCache>
  }
  runtime.__weebJikanEdgeFetcher = env.JIKAN_EDGE
  runtime.__weebRequireJikanEdgeBinding = true
  runtime.__weebSiteScreenshot = makeSiteScreenshot(env)
  runtime.__weebPluginCache = makePluginCache(env)

  try {
    requestData = await request.json()
  } catch {
    return json({ error: "Invalid JSON body" }, 400)
  }

  const pluginsMap = requestData.plugins || {}
  const enabledPlugins = Object.keys(pluginsMap).filter((key) => pluginsMap[key]?.enabled)
  log.info("generate.request", {
    plugins: enabledPlugins,
    order: requestData.pluginsOrder,
    style: requestData.style,
    size: requestData.size,
    // A preview ignores any userId it carries, so it never counts as authenticated.
    authenticated: requestData.preview !== true && !!requestData.userId,
    preview: requestData.preview === true,
  })

  if (!requestData.style || !requestData.size) {
    return json({ error: "style and size are required" }, 400)
  }

  const isPreview = requestData.preview === true

  // Fetch essential configs (secrets) from D1 if userId provided.
  // Username and other non-sensitive configs come directly from the request (svgs.plugins_config).
  let essentialConfigs: Record<string, any> = {}

  if (isPreview) {
    // Checked first: whatever else the body carries, a preview never reads a user's
    // secrets or takes inline ones. Only the dashboard can reach this Worker, but the
    // route that preceded the preview forwarded an attacker-supplied userId (b7d0e02).
    essentialConfigs = previewCredentials(requestData.plugins || {}, env)
  } else if (requestData.userId) {
    // The hash, never the id: this used to log the Clerk user id verbatim on every
    // authenticated generation. It is stable and joins straight into plugin_secrets.
    const user = await hashUserId(requestData.userId)
    try {
      essentialConfigs = await getUserEssentialConfigs(env.DB, requestData.userId, env.SECRETS_ENCRYPTION_KEY)
      log.info("secrets.loaded", { user, plugins: Object.keys(essentialConfigs) })
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      log.error("secrets.unavailable", { user, reason })
      // Neither case may read as "no secrets": the plugins would then report them as
      // missing when they could not be checked at all.
      if (error instanceof SecretsUnreadableError) {
        return json(
          {
            error: "Generator couldn't decrypt the user's secrets",
            code: "SECRETS_UNREADABLE",
            message: "Generator couldn't decrypt the user's secrets.",
            details: reason,
          },
          503
        )
      }
      return json(
        {
          error: "DATABASE_UNREACHABLE",
          code: "D1_UNREACHABLE",
          message: "Generator couldn't access D1.",
          details: reason,
        },
        503
      )
    }
  } else if (requestData.essentialConfigs) {
    // Allow essentialConfigs only for tests (test page). In production, always use userId.
    log.warn("secrets.inline", { note: "essentialConfigs provided in request body (test mode)" })
    essentialConfigs = requestData.essentialConfigs
  }

  // Applied after the user's own secrets and regardless of whether a userId was
  // given: an application credential is not tied to the account being rendered.
  // previewCredentials already did it for a preview.
  if (!isPreview) essentialConfigs = withAppCredentials(essentialConfigs, env)

  // Prepare plugins config - fully dynamic, iterates over all plugins in the request
  const plugins: Record<string, any> = {}
  for (const [pluginName, pluginConfig] of Object.entries(requestData.plugins || {})) {
    if (pluginConfig && typeof pluginConfig === "object" && "enabled" in pluginConfig) {
      plugins[pluginName] = {
        ...pluginConfig,
        enabled: pluginConfig.enabled === true,
        sections: pluginConfig.sections || [],
      }
    }
  }

  const pluginsOrder = requestData.pluginsOrder || Object.keys(plugins)

  // Map theme to defaultTheme or terminalTheme based on style
  const style = requestData.style as "default" | "terminal"
  const theme = requestData.theme || requestData.defaultTheme || requestData.terminalTheme

  const config: any = {
    style,
    size: requestData.size as "half" | "full",
    pluginsOrder,
    plugins,
    customCss: requestData.customCss || undefined,
    terminalTheme:
      style === "terminal" ? theme || requestData.terminalTheme || "default" : requestData.terminalTheme || undefined,
    defaultTheme:
      style === "default" ? theme || requestData.defaultTheme || "default" : requestData.defaultTheme || undefined,
    hideTerminalEmojis: requestData.hideTerminalEmojis || undefined,
    hideTerminalHeader: requestData.hideTerminalHeader || undefined,
    // Fonte global: apenas chaves conhecidas passam (validação final em PluginStyles).
    fontFamily: typeof requestData.fontFamily === "string" ? requestData.fontFamily.slice(0, 32) : undefined,
    // Título custom do header do terminal: texto puro, curto, sem markup.
    terminalHeaderText:
      typeof requestData.terminalHeaderText === "string"
        ? requestData.terminalHeaderText.replace(/[<>]/g, "").slice(0, 60)
        : undefined,
    primaryColor: requestData.primaryColor || "#ff7a00",
    colorMode: isAutoColorMode(requestData.colorMode) ? "auto" : undefined,
    customThemeColors: sanitizeCustomThemeColors(requestData.customThemeColors),
    animations: requestData.animations === true,
    essentialConfigs,
    dev: !isPreview && (requestData.dev === true || requestData.mock === true),
    // Nothing stores a preview's tiles, so it does not draw them.
    tiles: !isPreview && requestData.tiles === true,
  }

  // Validate required secrets and fields
  const requiredConfigValidation = validateRequiredConfig(config.plugins, essentialConfigs)
  if (!requiredConfigValidation.isValid) {
    log.warn("generate.missing_config", { missing: requiredConfigValidation.missing })
    return json(
      {
        error: "MISSING_REQUIRED_CONFIG",
        code: "MISSING_REQUIRED_SECRETS",
        message: "Missing required secrets or fields for enabled plugins",
        missing: requiredConfigValidation.missing,
      },
      400
    )
  }

  if (!validateConfig(config)) {
    const hasEnabledPlugin = Object.values(config.plugins || {}).some(
      (plugin: any) => plugin?.enabled === true && Array.isArray(plugin.sections) && plugin.sections.length > 0
    )

    const errorMessage = !hasEnabledPlugin
      ? "At least one plugin must be enabled with at least one section"
      : "Invalid configuration"

    return json({ error: errorMessage }, 400)
  }

  const normalizedConfig = normalizeConfig(config)
  const includeDebug = !isPreview && (requestData.debug === true || requestData.mock === true)

  try {
    const result = await generateSvg(normalizedConfig)

    const debugInfo = (result as any)._debug as
      | { pluginsData?: unknown; pluginsErrors?: Record<string, string> }
      | undefined
    const pluginErrors = debugInfo?.pluginsErrors || {}

    const response: any = {
      success: true,
      svg: result.svg,
      width: result.width,
      height: result.height,
      // Always present, not gated behind `debug` -- callers (cron, manual regenerate) need
      // to know whether any plugin degraded without requesting the full debug payload below,
      // which also carries pluginsData/config and isn't meant for routine, non-debug traffic.
      // Only plain error messages here (see svg-generator.ts), never pluginsData or secrets.
      pluginErrors,
      hasErrors: Object.keys(pluginErrors).length > 0,
    }
    // Absent when tiles were not asked for or failed to draw (svg-generator.ts).
    if (result.tiles) response.tiles = result.tiles

    if (includeDebug && debugInfo) {
      response.debug = {
        config: sanitizeConfig({
          ...normalizedConfig,
          essentialConfigs: sanitizeEssentialConfigs(normalizedConfig.essentialConfigs || {}),
        }),
        pluginsData: debugInfo.pluginsData,
        pluginsErrors: debugInfo.pluginsErrors,
      }
    }

    return json(response)
  } catch (error) {
    log.error("generate.failed", { reason: error instanceof Error ? error.message : String(error) })
    return json(
      {
        error: "Failed to generate SVG",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500
    )
  }
}

/**
 * POST /steam/resolve-vanity - traduz um nome de vanity da Steam em SteamID64.
 *
 * Vive aqui, e não no dashboard, porque a STEAM_API_KEY é credencial da aplicação e
 * mora neste worker (ver db/app-credentials.ts). O dashboard chega por service
 * binding, então nada disso passa pela internet pública e o segredo não precisa ser
 * duplicado em dois lugares -- onde uma cópia desatualizada viraria bug silencioso.
 *
 * Só o vanity: quando o usuário cola uma URL /profiles/, o ID já está na string e o
 * dashboard nem chama (ver functions/api/_shared/steam-id.ts).
 */
async function handleResolveVanity(request: Request, env: Env): Promise<Response> {
  if (!env.STEAM_API_KEY) {
    log.error("steam.resolve.no_key", { reason: "STEAM_API_KEY not configured" })
    return json({ error: "STEAM_UNAVAILABLE", message: "Steam is not configured on the server." }, 503)
  }

  let vanity: string
  try {
    vanity = String(((await request.json()) as { vanity?: string }).vanity || "").trim()
  } catch {
    return json({ error: "Invalid JSON body" }, 400)
  }
  if (!vanity) return json({ error: "vanity is required" }, 400)

  const url = `${"https://api.steampowered.com"}/ISteamUser/ResolveVanityURL/v0001/?key=${encodeURIComponent(
    env.STEAM_API_KEY
  )}&vanityurl=${encodeURIComponent(vanity)}`

  const response = await fetch(url)
  if (!response.ok) {
    log.warn("steam.resolve.upstream", { status: response.status })
    return json({ error: "STEAM_UPSTREAM", message: `Steam responded ${response.status}.` }, 502)
  }

  // success: 1 achou, 42 não achou. Qualquer outro valor tratamos como não achou.
  const body = (await response.json()) as { response?: { success?: number; steamid?: string } }
  const steamId = body.response?.success === 1 ? body.response.steamid : undefined

  return json({ steamId: steamId ?? null })
}

/**
 * Cron Trigger handler (see [triggers] in wrangler.toml): calls the dashboard's
 * cron endpoint (weeb-dashboard/functions/api/cron/generate-svgs.ts), which owns
 * the actual "which SVGs are due" + regenerate + save-to-R2 logic, and loops
 * until a batch comes back under the endpoint's per-call limit (50).
 */
async function runScheduledGeneration(env: Env): Promise<void> {
  if (!env.CRON_SECRET) {
    log.error("cron.skipped", { reason: "CRON_SECRET not configured" })
    return
  }

  // Sem default embutido, mesmo padrão fail-closed do CRON_SECRET acima. Um domínio
  // hardcoded aqui sobrevive a uma troca de domínio e faz o cron seguir apontando para
  // o endereço antigo sem nada no log -- justamente o erro que a migração do Clerk
  // pode provocar (ver docs/clerk-production-migration.md).
  const dashboardUrl = env.DASHBOARD_URL
  if (!dashboardUrl) {
    log.error("cron.skipped", { reason: "DASHBOARD_URL not configured" })
    return
  }

  let totalProcessed = 0
  let totalFailed = 0

  for (let run = 1; run <= 20; run++) {
    let batch = 0
    try {
      const response = await fetch(`${dashboardUrl}/api/cron/generate-svgs`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.CRON_SECRET}`,
          "Content-Type": "application/json",
        },
      })
      const result = (await response.json().catch(() => ({}))) as CronBatchResult

      // A 401 or a 500 carries no "processed" either. It used to be read as 0 and
      // logged at info, so a cron failing every night looked like one with nothing to do.
      if (!response.ok) {
        log.error("cron.batch_rejected", { run, status: response.status, reason: result.error })
        break
      }

      batch = result.processed || 0
      const failed = result.results?.failed ?? 0
      totalProcessed += batch
      totalFailed += failed

      // svgs.last_error keeps only the latest failure per SVG; these lines are the history.
      for (const reason of result.results?.errors ?? []) {
        log.warn("cron.svg_failed", { run, reason })
      }
      log.info("cron.batch", { run, processed: batch, failed, total: totalProcessed })
    } catch (error) {
      log.error("cron.batch_failed", { run, reason: error instanceof Error ? error.message : String(error) })
      break
    }

    if (batch < 50) break
  }

  log.info("cron.complete", { totalProcessed, totalFailed })
}

/** What weeb-dashboard/functions/api/cron/generate-svgs.ts answers. */
interface CronBatchResult {
  processed?: number
  error?: string
  results?: { success: number; failed: number; errors: string[] }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 200, headers: CORS_HEADERS })
    }

    const url = new URL(request.url)

    if (url.pathname === "/test" && request.method === "GET") {
      return new Response("SVG Generator is running!", {
        status: 200,
        headers: { ...CORS_HEADERS, "Content-Type": "text/plain" },
      })
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405)
    }

    // Antes do handler genérico, que hoje atende POST em qualquer caminho.
    if (url.pathname === "/steam/resolve-vanity") {
      return handleResolveVanity(request, env)
    }

    return handleGenerate(request, env)
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledGeneration(env))
  },
}
