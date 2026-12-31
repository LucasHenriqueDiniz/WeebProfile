/**
 * The sites a card was given and the rules of what each one shows, as both the fetch and the
 * editor's drawings read them. It reaches the editor's own code, so it brings no plugin with it.
 */

import { MAX_ITEM_IMAGE_BYTES, validImageDataUri } from "../../../utils/image-data-uri"
import { assertSafePublicUrl } from "../../../utils/url-guard"
import { MAX_WEBSITES } from "../plugin.metadata"
import type { WebsiteConfigItem, WebsiteImageSource, WebsitesConfig } from "../types"

export { MAX_WEBSITES }
export type { SitePage } from "../types"

/** Aceita "example.com" além de "https://example.com" e valida o resultado. */
export function normalizeUrl(raw: unknown): URL | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (trimmed === "") return null
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    return assertSafePublicUrl(candidate)
  } catch {
    return null
  }
}

export function readItems(config: WebsitesConfig): WebsiteConfigItem[] {
  const ne = config.nonEssential || {}
  const raw = ne.websites_items ?? (config.websites_items as WebsiteConfigItem[] | undefined)
  return Array.isArray(raw) ? raw : []
}

export function readOption<T>(config: WebsitesConfig, key: string, fallback: T): T {
  const ne = (config.nonEssential || {}) as Record<string, unknown>
  const value = ne[key] !== undefined ? ne[key] : (config as Record<string, unknown>)[key]
  return value === undefined ? fallback : (value as T)
}

/** Descarta URLs inválidas e duplicadas, preservando a ordem do usuário. */
export function sanitizeItems(items: WebsiteConfigItem[], max: number): Array<{ url: URL; item: WebsiteConfigItem }> {
  const seen = new Set<string>()
  const result: Array<{ url: URL; item: WebsiteConfigItem }> = []

  for (const item of items) {
    if (!item || typeof item !== "object") continue
    const url = normalizeUrl(item.url)
    if (!url) continue
    const key = url.toString().replace(/\/$/, "")
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ url, item })
    if (result.length >= max) break
  }

  return result
}

/** What the card's options say of its sites. */
export function cardOptions(config: WebsitesConfig) {
  return {
    max: Math.min(Math.max(1, Number(readOption(config, "websites_max", 6)) || 6), MAX_WEBSITES),
    autofill: readOption<boolean>(config, "websites_autofill", true) !== false,
    showThumbnail: readOption<boolean>(config, "websites_show_thumbnail", true) !== false,
    showDescription: readOption<boolean>(config, "websites_show_description", true) !== false,
  }
}

export function typedTexts(item: WebsiteConfigItem): { title: string; description: string } {
  return {
    title: typeof item.title === "string" ? item.title.trim() : "",
    description: typeof item.description === "string" ? item.description.trim() : "",
  }
}

/** What a site is called and said to be: typed, else the page's, else the domain. */
export function siteTexts(
  url: URL,
  item: WebsiteConfigItem,
  page: { title?: string | null; description?: string | null } | null,
  showDescription: boolean
) {
  const domain = url.hostname.replace(/^www\./, "")
  const typed = typedTexts(item)
  return {
    url: url.toString(),
    domain,
    title: typed.title || page?.title || domain,
    description: showDescription ? typed.description || page?.description || null : null,
  }
}

/**
 * Where the thumbnail comes from. A site saved before the option has no source, and keeps the
 * rule it had: its own image when it has one, the page's preview otherwise. The own image is a
 * file uploaded in the wizard, kept in the config as a data URI, or an address to fetch.
 */
export function pictureChoice(item: WebsiteConfigItem) {
  const uploaded = validImageDataUri(item.image, MAX_ITEM_IMAGE_BYTES)
  const address = uploaded ? null : (normalizeUrl(item.image)?.toString() ?? null)
  const picked = item.image_source
  const source: WebsiteImageSource =
    picked === "auto" || picked === "screenshot" || picked === "custom"
      ? picked
      : uploaded !== null || address !== null
        ? "custom"
        : "auto"
  return { source, uploaded, address }
}
