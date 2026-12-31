import type { PagesFunction } from "@cloudflare/workers-types"
import type { CloudflareEnv } from "../_shared/auth"
import { getAuthUserId, unauthorized, serverError } from "../_shared/auth"
import { checkDrawings } from "../_shared/custom-drawings"
import { getDb, queryInChunks } from "../_shared/db"
import { listedConfig } from "../_shared/listed-config"
import { likesByTemplate, likesOf, type TemplateLikes } from "../_shared/template-likes"
import { parseBody, templateCreateSchema } from "../_shared/validation"
import { templates, svgs } from "../../../lib/db/schema"
import { templateForViewer } from "../../../lib/templates/template-for-viewer"
import { withoutLargeContent } from "../../../lib/utils/large-content"
import { eq, and, desc, getTableColumns, inArray, ne } from "drizzle-orm"

async function withPreviewUrls<T extends { svgId: string | null }>(
  db: ReturnType<typeof getDb>,
  rows: T[]
): Promise<(T & { previewUrl: string | null })[]> {
  const svgIds = rows.map((r) => r.svgId).filter((id): id is string => Boolean(id))
  if (svgIds.length === 0) return rows.map((r) => ({ ...r, previewUrl: null }))

  const svgRows = await queryInChunks(svgIds, (chunk) =>
    db.select({ id: svgs.id, storageUrl: svgs.storageUrl }).from(svgs).where(inArray(svgs.id, chunk))
  )
  const urlById = new Map(svgRows.map((s) => [s.id, s.storageUrl]))

  return rows.map((r) => ({ ...r, previewUrl: (r.svgId && urlById.get(r.svgId)) || null }))
}

function setTerminalConfigs(
  uiConfig: Record<string, any>,
  configs: {
    hideTerminalEmojis?: boolean
    hideTerminalHeader?: boolean
    hideTerminalCommand?: boolean
    fontFamily?: string
    terminalHeaderText?: string
  }
): Record<string, any> {
  return {
    ...uiConfig,
    ...(configs.hideTerminalEmojis !== undefined && { hideTerminalEmojis: configs.hideTerminalEmojis }),
    ...(configs.hideTerminalHeader !== undefined && { hideTerminalHeader: configs.hideTerminalHeader }),
    ...(configs.hideTerminalCommand !== undefined && { hideTerminalCommand: configs.hideTerminalCommand }),
    ...(configs.fontFamily !== undefined && { fontFamily: configs.fontFamily }),
    ...(configs.terminalHeaderText !== undefined && { terminalHeaderText: configs.terminalHeaderText }),
  }
}

/**
 * The most public templates one listing returns, newest first. Anyone can ask for the
 * list, signed in or not, so its size cannot follow the size of the table.
 */
const MAX_PUBLIC_TEMPLATES = 100

/** A template as a list reads it. */
const LISTED = { ...getTableColumns(templates), pluginsConfig: listedConfig(templates.pluginsConfig) }

/** `?limit=`: what was asked for up to the maximum, and the maximum for anything that is not a count. */
function publicLimit(param: string | null): number {
  const asked = parseInt(param ?? "", 10)
  return asked > 0 ? Math.min(asked, MAX_PUBLIC_TEMPLATES) : MAX_PUBLIC_TEMPLATES
}

/**
 * The rows as the viewer may see them, with the preview image and the likes of each. A list
 * goes without the drawings and uploaded images, taken out first so that none of them is
 * checked: GET /api/templates/[id] has them.
 */
async function listed(db: ReturnType<typeof getDb>, rows: (typeof templates.$inferSelect)[], viewerId: string | null) {
  // The gallery still opens if the likes cannot be read; they only show as zero.
  const likes = await likesByTemplate(
    db,
    rows.map((t) => t.id),
    viewerId
  ).catch((error) => {
    console.error("Could not read the template likes:", error)
    return new Map<string, TemplateLikes>()
  })
  return (await withPreviewUrls(db, rows)).map((t) => ({
    ...templateForViewer({ ...t, pluginsConfig: withoutLargeContent(t.pluginsConfig) }, viewerId),
    ...likesOf(likes, t.id),
  }))
}

/**
 * GET /api/templates - List templates (user's own + public)
 * Supports ?public=true for unauthenticated public listing
 */
export const onRequestGet: PagesFunction<CloudflareEnv> = async ({ request, env }) => {
  try {
    const { searchParams } = new URL(request.url)
    const userId = await getAuthUserId(request, env)
    const db = getDb(env)

    if (searchParams.get("public") === "true") {
      const publicTemplates = await db
        .select(LISTED)
        .from(templates)
        .where(eq(templates.isPublic, true))
        .orderBy(desc(templates.createdAt))
        .limit(publicLimit(searchParams.get("limit")))

      return Response.json({ templates: await listed(db, publicTemplates, userId) })
    }

    if (!userId) return unauthorized()

    const userTemplates = await db.select(LISTED).from(templates).where(eq(templates.userId, userId))
    const publicTemplates = await db
      .select(LISTED)
      .from(templates)
      .where(and(eq(templates.isPublic, true), ne(templates.userId, userId)))
      .orderBy(desc(templates.createdAt))
      .limit(MAX_PUBLIC_TEMPLATES)

    return Response.json({ templates: await listed(db, [...userTemplates, ...publicTemplates], userId) })
  } catch (e) {
    return serverError(e)
  }
}

/**
 * POST /api/templates - Create a new template
 */
export const onRequestPost: PagesFunction<CloudflareEnv> = async ({ request, env }) => {
  try {
    const userId = await getAuthUserId(request, env)
    if (!userId) return unauthorized()

    const parsed = await parseBody(request, templateCreateSchema)
    if (!parsed.ok) return parsed.response
    const {
      name,
      description,
      svgId,
      style,
      size,
      theme,
      hideTerminalEmojis,
      hideTerminalHeader,
      hideTerminalCommand,
      fontFamily,
      terminalHeaderText,
      customCss,
      pluginsOrder,
      pluginsConfig,
      uiConfig,
      isPublic,
    } = parsed.data

    const drawings = checkDrawings(pluginsConfig ?? {})
    if (!drawings.ok) return drawings.response

    let finalUiConfig = { ...(uiConfig || {}) }
    if (
      hideTerminalEmojis !== undefined ||
      hideTerminalHeader !== undefined ||
      hideTerminalCommand !== undefined ||
      fontFamily !== undefined ||
      terminalHeaderText !== undefined
    ) {
      finalUiConfig = setTerminalConfigs(finalUiConfig, {
        hideTerminalEmojis,
        hideTerminalHeader,
        hideTerminalCommand,
        fontFamily,
        terminalHeaderText,
      })
    }

    const db = getDb(env)
    const [newTemplate] = await db
      .insert(templates)
      .values({
        userId,
        name,
        description: description || null,
        svgId: svgId || null,
        style: style || "default",
        size: size || "half",
        theme: theme || "default",
        customCss: customCss || null,
        pluginsOrder: pluginsOrder || null,
        pluginsConfig: drawings.pluginsConfig,
        uiConfig: finalUiConfig,
        isPublic: isPublic || false,
      })
      .returning()

    return Response.json({ template: newTemplate }, { status: 201 })
  } catch (e) {
    return serverError(e)
  }
}
