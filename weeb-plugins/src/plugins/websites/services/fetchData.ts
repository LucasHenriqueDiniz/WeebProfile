/**
 * Busca de dados do plugin Websites
 *
 * Diferente dos outros plugins, aqui não existe API: cada site cadastrado pelo
 * usuário é buscado diretamente para ler suas meta tags e a imagem de preview.
 * Por isso tudo passa pelo url-guard e toda falha degrada em silêncio — um site
 * fora do ar nunca pode derrubar o card inteiro.
 */

import { MAX_ITEM_IMAGE_BYTES, validImageDataUri } from "../../../utils/image-data-uri"
import { urlToDataUriDirect } from "../../../utils/image-to-base64"
import { assertSafePublicUrl } from "../../../utils/url-guard"
import { MAX_WEBSITES } from "../plugin.metadata"
import type { WebsiteConfigItem, WebsiteEntry, WebsiteImageSource, WebsitesConfig, WebsitesData } from "../types"
import { siteScreenshot } from "./screenshot"
import { fetchSiteMeta } from "./site-meta"
import { getMockWebsitesData } from "./mock-data"

/** Limites de payload por imagem embutida no SVG. */
const THUMBNAIL_MAX_BYTES = 300_000
const FAVICON_MAX_BYTES = 30_000

/** Timeout por imagem — mais curto que o padrão de 15s, já que são várias por site. */
const IMAGE_TIMEOUT_MS = 6_000

/** Quantos sites são resolvidos ao mesmo tempo. */
const FETCH_CONCURRENCY = 4

/**
 * Orçamento total de rede da geração. Com 12 sites, cada um podendo fazer um
 * fetch de HTML e até quatro de imagem, o pior caso passaria de um minuto.
 * Estourado o prazo, os sites restantes usam só o que o usuário digitou.
 */
const NETWORK_BUDGET_MS = 20_000

/**
 * A screenshot takes 5 to 45 s (the longest is a page taken twice). What was left of the
 * budget when it ends may not cover the preview image that replaces a failed one, nor the
 * sites waiting their turn, so each screenshot leaves at least this much, up to the cap.
 */
const AFTER_SCREENSHOT_MS = 10_000
const NETWORK_BUDGET_CAP_MS = 60_000

/**
 * Único serviço externo usado pelo plugin. Existe porque o /favicon.ico da
 * maioria dos sites é image/x-icon, reprovado pelo MIME allowlist e pelo check
 * de magic bytes de `urlToDataUriDirect`; este endpoint normaliza tudo para PNG.
 */
const FAVICON_SERVICE = "https://www.google.com/s2/favicons"

function faviconUrl(domain: string, size: number): string {
  return `${FAVICON_SERVICE}?domain=${encodeURIComponent(domain)}&sz=${size}`
}

/** Aceita "example.com" além de "https://example.com" e valida o resultado. */
function normalizeUrl(raw: unknown): URL | null {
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

function readItems(config: WebsitesConfig): WebsiteConfigItem[] {
  const ne = config.nonEssential || {}
  const raw = ne.websites_items ?? (config.websites_items as WebsiteConfigItem[] | undefined)
  return Array.isArray(raw) ? raw : []
}

function readOption<T>(config: WebsitesConfig, key: string, fallback: T): T {
  const ne = (config.nonEssential || {}) as Record<string, unknown>
  const value = ne[key] !== undefined ? ne[key] : (config as Record<string, unknown>)[key]
  return value === undefined ? fallback : (value as T)
}

/** Descarta URLs inválidas e duplicadas, preservando a ordem do usuário. */
function sanitizeItems(items: WebsiteConfigItem[], max: number): Array<{ url: URL; item: WebsiteConfigItem }> {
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

/** Tenta cada candidato em ordem e devolve o primeiro que virar data URI. */
async function firstEmbeddableImage(
  candidates: Array<string | null>,
  maxBytes: number,
  hasBudget: () => boolean
): Promise<string | null> {
  for (const candidate of candidates) {
    if (!candidate) continue
    if (!hasBudget()) return null
    try {
      assertSafePublicUrl(candidate)
      const { dataUri } = await urlToDataUriDirect(candidate, {
        maxBytes,
        timeout: IMAGE_TIMEOUT_MS,
        // A URL veio do usuário (ou do HTML dele): um host público pode
        // redirecionar para um privado, então o destino final é revalidado.
        validateFinalUrl: assertSafePublicUrl,
      })
      return dataUri
    } catch {
      // Imagem inacessível, grande demais ou em formato não suportado: próxima.
    }
  }
  return null
}

/**
 * The thumbnail source the user picked. A site saved before the option has none, and
 * keeps the rule it had: its own image when it has one, the page's preview otherwise.
 */
function imageSource(item: WebsiteConfigItem, hasOwnImage: boolean): WebsiteImageSource {
  const picked = item.image_source
  if (picked === "auto" || picked === "screenshot" || picked === "custom") return picked
  return hasOwnImage ? "custom" : "auto"
}

async function resolveWebsite(
  url: URL,
  item: WebsiteConfigItem,
  options: {
    autofill: boolean
    showThumbnail: boolean
    showDescription: boolean
    hasBudget: () => boolean
    afterScreenshot: () => void
  }
): Promise<WebsiteEntry> {
  const domain = url.hostname.replace(/^www\./, "")
  const manualTitle = typeof item.title === "string" ? item.title.trim() : ""
  const manualDescription = typeof item.description === "string" ? item.description.trim() : ""
  // The own image: a file uploaded in the wizard, kept in the config as a data URI and
  // embedded as it is, or an address to fetch.
  const uploadedImage = validImageDataUri(item.image, MAX_ITEM_IMAGE_BYTES)
  const manualImage = uploadedImage ? null : (normalizeUrl(item.image)?.toString() ?? null)

  const meta = options.autofill && options.hasBudget() ? await fetchSiteMeta(url.toString()) : null
  const source = imageSource(item, uploadedImage !== null || manualImage !== null)

  // A screenshot and an upload come as data URIs already; the other sources are URLs to
  // fetch, tried in order. A failed screenshot falls back to the own image, then the
  // page's preview.
  let screenshot: string | null = null
  if (options.showThumbnail && source === "screenshot" && options.hasBudget()) {
    screenshot = await siteScreenshot(url.toString())
    options.afterScreenshot()
  }
  const candidates =
    source === "auto"
      ? [meta?.imageUrl ?? null, meta?.iconUrl ?? null]
      : [manualImage, meta?.imageUrl ?? null, meta?.iconUrl ?? null]
  const ready = screenshot ?? (source === "auto" ? null : uploadedImage)
  const thumbnail = options.showThumbnail
    ? (ready ?? (await firstEmbeddableImage(candidates, THUMBNAIL_MAX_BYTES, options.hasBudget)))
    : null

  const favicon = await firstEmbeddableImage([faviconUrl(domain, 64)], FAVICON_MAX_BYTES, options.hasBudget)

  return {
    url: url.toString(),
    domain,
    title: manualTitle || meta?.title || domain,
    description: options.showDescription ? manualDescription || meta?.description || null : null,
    // Sem thumbnail própria, o favicon ainda dá algo para mostrar no card.
    thumbnail: thumbnail ?? (options.showThumbnail ? favicon : null),
    favicon,
  }
}

/** Roda `worker` sobre `items` com um teto de tarefas simultâneas. */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<Array<R | null>> {
  const results: Array<R | null> = new Array(items.length).fill(null)
  let cursor = 0

  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const index = cursor++
      if (index >= items.length) return
      try {
        results[index] = await worker(items[index]!, index)
      } catch {
        results[index] = null
      }
    }
  })

  await Promise.all(runners)
  return results
}

export async function fetchWebsitesData(
  config: WebsitesConfig,
  dev = false,
  previewMode = false
): Promise<WebsitesData> {
  const max = Math.min(Math.max(1, Number(readOption(config, "websites_max", 6)) || 6), MAX_WEBSITES)

  // Preview e dev nunca fazem rede: a config de preview vem sem sites cadastrados.
  if (dev || previewMode) return getMockWebsitesData(max)

  const entries = sanitizeItems(readItems(config), max)
  if (entries.length === 0) return { websites: [] }

  const startedAt = Date.now()
  let deadline = startedAt + NETWORK_BUDGET_MS
  const options = {
    autofill: readOption<boolean>(config, "websites_autofill", true) !== false,
    showThumbnail: readOption<boolean>(config, "websites_show_thumbnail", true) !== false,
    showDescription: readOption<boolean>(config, "websites_show_description", true) !== false,
    hasBudget: () => Date.now() < deadline,
    afterScreenshot: () => {
      deadline = Math.max(deadline, Math.min(Date.now() + AFTER_SCREENSHOT_MS, startedAt + NETWORK_BUDGET_CAP_MS))
    },
  }

  const resolved = await mapWithConcurrency(entries, FETCH_CONCURRENCY, ({ url, item }) =>
    resolveWebsite(url, item, options)
  )

  // A site that failed to resolve keeps its place, with what the user typed. Dropping it
  // moved every later site up one: in a README of one image per site (Plugin.tiles),
  // whose links were written when the snippet was copied, image n then showed the site
  // after the one its link opens, until the next generation.
  return { websites: resolved.map((entry, i) => entry ?? plainWebsite(entries[i]!.url, entries[i]!.item)) }
}

/** A site with only what the user typed: no page read, no image. */
function plainWebsite(url: URL, item: WebsiteConfigItem): WebsiteEntry {
  const domain = url.hostname.replace(/^www\./, "")
  const title = typeof item.title === "string" ? item.title.trim() : ""
  const description = typeof item.description === "string" ? item.description.trim() : ""
  return {
    url: url.toString(),
    domain,
    title: title || domain,
    description: description || null,
    thumbnail: null,
    favicon: null,
  }
}
