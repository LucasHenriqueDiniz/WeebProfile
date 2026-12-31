import type { PagesFunction } from "@cloudflare/workers-types"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { CUSTOM_SECTION } from "@weeb/weeb-plugins/custom"
import type { CloudflareEnv } from "./_shared/auth"
import { badRequest, getAuthUserId, serverError, unauthorized } from "./_shared/auth"
import { getDb } from "./_shared/db"
import { attachError } from "./_shared/error-log"
import { claimUserSlot } from "./_shared/preview-rate-limit"
import { postToGenerator } from "./_shared/svg-generation"

/**
 * POST /api/drawing-values `{ plugin, config }` -- the signed-in person's values for the
 * drawings of one plugin, as the editor draws them: its Custom section, or, for Websites, what
 * each site's page says. The generator reads their secrets by the session's id and fetches;
 * nothing is stored. See docs/custom-section.md.
 */

/** A plugin's config without its drawing is a few hundred characters. */
export const MAX_CONFIG_CHARS = 50_000
/** The longest config, in letters of up to 3 bytes, and what goes around it. */
const MAX_BODY_BYTES = 200_000

const hasCustomSection = (plugin: string): boolean =>
  Object.prototype.hasOwnProperty.call(PLUGINS_METADATA, plugin) &&
  PLUGINS_METADATA[plugin as keyof typeof PLUGINS_METADATA].sections.some(({ id }) => id === CUSTOM_SECTION)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)

/** The body as JSON, never read past `max` bytes: null when it is longer or is not JSON. */
async function readJson(request: Request, max: number): Promise<unknown> {
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let text = ""
  let bytes = 0
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    bytes += part.value.byteLength
    if (bytes > max) {
      await reader.cancel().catch(() => undefined)
      return null
    }
    text += decoder.decode(part.value, { stream: true })
  }
  try {
    return JSON.parse(text + decoder.decode())
  } catch {
    return null
  }
}

/**
 * What the generator is asked about Websites: of each site, what its page's answer depends on.
 * Null without a list, or with an uploaded picture, which the browser has already.
 */
function sitesConfig(config: Record<string, unknown>) {
  const items = config.websites_items
  if (!Array.isArray(items)) return null
  const sites = items.filter(isRecord).map(({ url, image_source, image }) => ({ url, image_source, image }))
  const uploaded = sites.some(({ image }) => typeof image === "string" && /^\s*data:/i.test(image))
  return uploaded ? null : { websites_items: sites }
}

const noAnswer = (cause: unknown) =>
  attachError(Response.json({ error: "The data could not be fetched. Try again shortly." }, { status: 502 }), cause)

export const onRequestPost: PagesFunction<CloudflareEnv> = async ({ request, env }) => {
  try {
    const userId = await getAuthUserId(request, env)
    if (!userId) return unauthorized()

    const body = await readJson(request as unknown as Request, MAX_BODY_BYTES)
    if (!isRecord(body)) return badRequest("A JSON body of at most 200000 bytes is required")
    const { plugin, config } = body
    if (typeof plugin !== "string" || !(plugin === "websites" || hasCustomSection(plugin))) {
      return badRequest("This plugin has no Custom section")
    }
    if (!isRecord(config) || JSON.stringify(config).length > MAX_CONFIG_CHARS) {
      return badRequest("config is required, at most 50000 characters")
    }
    const asked = plugin === "websites" ? sitesConfig(config) : config
    if (!asked) return badRequest("config needs websites_items, with no uploaded picture")

    // Every call reads the person's accounts on other sites
    const slot = await claimUserSlot(getDb(env), userId, new Date())
    if (!slot.claimed) {
      return Response.json(
        {
          error: `Too many requests for your data. Try again in ${slot.retryAfterSeconds} second(s).`,
          code: "RATE_LIMITED",
        },
        { status: 429, headers: { "Retry-After": String(slot.retryAfterSeconds) } }
      )
    }

    let response: Response
    try {
      // Once: a retry would ask the other sites again, and the editor offers one
      response = await postToGenerator(env, "/drawing-values", { userId, plugin, config: asked })
    } catch (error) {
      return noAnswer(error)
    }
    const answer = (await response.json().catch(() => null)) as Record<string, unknown> | null

    if (response.ok && isRecord(answer?.values)) return Response.json({ values: answer.values })
    if (response.status === 400 && answer) {
      return Response.json({ error: answer.error, code: answer.code, missing: answer.missing }, { status: 400 })
    }
    // The plugin's own message, which the person can act on
    if (response.status === 502 && typeof answer?.error === "string") {
      return Response.json({ error: answer.error }, { status: 502 })
    }
    return noAnswer(
      new Error(`drawing-values: the generator answered ${response.status} ${String(answer?.code ?? "")}`)
    )
  } catch (e) {
    return serverError(e)
  }
}
