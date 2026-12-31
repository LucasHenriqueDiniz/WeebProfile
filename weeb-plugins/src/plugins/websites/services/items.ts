/** The sites a card was given, as both the fetch and the drawings read them. */

import { assertSafePublicUrl } from "../../../utils/url-guard"
import type { WebsiteConfigItem, WebsitesConfig } from "../types"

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
