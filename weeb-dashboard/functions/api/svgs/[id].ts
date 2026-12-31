import type { PagesFunction } from "@cloudflare/workers-types"
import type { CloudflareEnv } from "../_shared/auth"
import { getAuthUserId, unauthorized, notFound, badRequest, serverError } from "../_shared/auth"
import { checkDrawings } from "../_shared/custom-drawings"
import { getDb } from "../_shared/db"
import { deleteSvgFromR2 } from "../_shared/storage"
import { svgs } from "../../../lib/db/schema"
import { eq, and, ne } from "drizzle-orm"
import { assertPluginsMatchEntityType } from "../_shared/artifact-types"
import { parseBody, svgUpdateSchema } from "../_shared/validation"
import { uniqueSvgName } from "../_shared/svg-name"

/**
 * GET /api/svgs/[id] - Get a specific SVG
 */
export const onRequestGet: PagesFunction<CloudflareEnv> = async ({ request, env, params }) => {
  try {
    const userId = await getAuthUserId(request, env)
    if (!userId) return unauthorized()

    const id = params.id as string
    const db = getDb(env)

    const [svg] = await db
      .select()
      .from(svgs)
      .where(and(eq(svgs.id, id), eq(svgs.userId, userId)))
      .limit(1)

    if (!svg) return notFound("SVG")

    return Response.json({ svg })
  } catch (e) {
    return serverError(e)
  }
}

/**
 * PUT /api/svgs/[id] - Update SVG
 */
export const onRequestPut: PagesFunction<CloudflareEnv> = async ({ request, env, params }) => {
  try {
    const userId = await getAuthUserId(request, env)
    if (!userId) return unauthorized()

    const id = params.id as string
    const db = getDb(env)

    const [existingSvg] = await db
      .select()
      .from(svgs)
      .where(and(eq(svgs.id, id), eq(svgs.userId, userId)))
      .limit(1)

    if (!existingSvg) return notFound("SVG")

    const parsed = await parseBody(request, svgUpdateSchema)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    const nextEntityType = body.entityType !== undefined ? body.entityType : existingSvg.entityType
    const nextPluginsConfig = body.pluginsConfig !== undefined ? body.pluginsConfig : existingSvg.pluginsConfig
    const entityTypeError = assertPluginsMatchEntityType(nextEntityType, nextPluginsConfig)
    if (entityTypeError) return badRequest(entityTypeError)

    const drawings = body.pluginsConfig !== undefined ? checkDrawings(body.pluginsConfig) : undefined
    if (drawings && !drawings.ok) return drawings.response

    // The wizard sends the name on every save, regenerated from the plugins, so it is
    // checked against the user's other SVGs each time, never against this one.
    let nextName = existingSvg.name
    if (body.name) {
      const others = await db
        .select({ name: svgs.name })
        .from(svgs)
        .where(and(eq(svgs.userId, userId), ne(svgs.id, id)))
      nextName = uniqueSvgName(
        body.name,
        others.map((svg) => svg.name)
      )
    }

    const [updatedSvg] = await db
      .update(svgs)
      .set({
        name: nextName,
        entityType: nextEntityType,
        artifactType: body.artifactType !== undefined ? body.artifactType : existingSvg.artifactType,
        variant: body.variant !== undefined ? body.variant : existingSvg.variant,
        style: body.style || existingSvg.style,
        size: body.size || existingSvg.size,
        theme: body.theme !== undefined ? body.theme : existingSvg.theme,
        customCss: body.customCss !== undefined ? body.customCss : existingSvg.customCss,
        pluginsOrder: body.pluginsOrder !== undefined ? body.pluginsOrder || null : existingSvg.pluginsOrder,
        pluginsConfig: drawings ? drawings.pluginsConfig : nextPluginsConfig,
        uiConfig: body.uiConfig !== undefined ? body.uiConfig : existingSvg.uiConfig,
        isPaused: body.isPaused !== undefined ? body.isPaused : existingSvg.isPaused,
      })
      .where(eq(svgs.id, id))
      .returning()

    return Response.json({ svg: updatedSvg })
  } catch (e) {
    return serverError(e)
  }
}

/**
 * DELETE /api/svgs/[id] - Delete SVG
 */
export const onRequestDelete: PagesFunction<CloudflareEnv> = async ({ request, env, params }) => {
  try {
    const userId = await getAuthUserId(request, env)
    if (!userId) return unauthorized()

    const id = params.id as string
    const db = getDb(env)

    const [existingSvg] = await db
      .select()
      .from(svgs)
      .where(and(eq(svgs.id, id), eq(svgs.userId, userId)))
      .limit(1)

    if (!existingSvg) return notFound("SVG")

    if (existingSvg.storagePath) {
      await deleteSvgFromR2(env, id)
    }

    await db.delete(svgs).where(eq(svgs.id, id))
    // Again, and whatever storagePath said: a generation that finished in between
    // wrote the image back. Any later one finds no row and takes it down itself
    // (publishGeneratedSvg).
    await deleteSvgFromR2(env, id)

    return Response.json({ success: true })
  } catch (e) {
    return serverError(e)
  }
}
