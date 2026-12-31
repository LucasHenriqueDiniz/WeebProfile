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
import { drawingStyleOf, type DrawingStyle, forSite, parseSiteDrawing, siteNeeds } from "../custom"
import { MAX_WEBSITES } from "../plugin.metadata"
import type { WebsiteConfigItem, WebsiteEntry, WebsiteImageSource, WebsitesConfig, WebsitesData } from "../types"
import { normalizeUrl, readItems, readOption, sanitizeItems } from "./items"
import { siteScreenshot } from "./screenshot"
import { fetchSiteMeta, type SiteMeta } from "./site-meta"
import { getMockWebsitesData } from "./mock-data"

/** Limites de payload por imagem embutida no SVG. */
const THUMBNAIL_MAX_BYTES = 300_000
const FAVICON_MAX_BYTES = 30_000
/** The icon a drawing shows: the page's own, 180px as a rule, or the favicon service at 128. */
const ICON_MAX_BYTES = 60_000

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
 * A screenshot takes 5 to 30 s (the longest is a page taken twice), and only starts within
 * the budget above. The images still to load, such as the preview that replaces a failed
 * one, may go on until this moment. The dashboard gives up on the generation after 60 s.
 */
const IMAGES_BUDGET_MS = 50_000

/**
 * Único serviço externo usado pelo plugin. Existe porque o /favicon.ico da
 * maioria dos sites é image/x-icon, reprovado pelo MIME allowlist e pelo check
 * de magic bytes de `urlToDataUriDirect`; este endpoint normaliza tudo para PNG.
 */
const FAVICON_SERVICE = "https://www.google.com/s2/favicons"

function faviconUrl(domain: string, size: number): string {
  return `${FAVICON_SERVICE}?domain=${encodeURIComponent(domain)}&sz=${size}`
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

interface ResolveOptions {
  autofill: boolean
  showThumbnail: boolean
  showDescription: boolean
  hasBudget: () => boolean
  hasImageBudget: () => boolean
}

/**
 * A site drawn by a drawing: only what the drawing reads is asked for, and the page itself only
 * when something of that is still missing. Its picture is never the icon, which has a place of
 * its own in a drawing.
 */
async function resolveDrawnWebsite(
  url: URL,
  item: WebsiteConfigItem,
  style: DrawingStyle,
  options: ResolveOptions
): Promise<WebsiteEntry> {
  const domain = url.hostname.replace(/^www\./, "")
  const manualTitle = typeof item.title === "string" ? item.title.trim() : ""
  const manualDescription = typeof item.description === "string" ? item.description.trim() : ""
  const need = siteNeeds(item, style)

  let page: Promise<SiteMeta | null> | undefined
  const readPage = () =>
    (page ??= options.autofill && options.hasBudget() ? fetchSiteMeta(url.toString()) : Promise.resolve(null))
  const missing =
    (need.title && !manualTitle) ||
    (need.description && options.showDescription && !manualDescription) ||
    need.color ||
    need.icon
  const meta = missing ? await readPage() : null

  // As in the other styles, only a site with a screenshot has the longer limit for its images
  const hasImageBudget = item.image_source === "screenshot" ? options.hasImageBudget : options.hasBudget
  const picture = async (): Promise<string | null> => {
    const uploaded = validImageDataUri(item.image, MAX_ITEM_IMAGE_BYTES)
    const address = uploaded ? null : (normalizeUrl(item.image)?.toString() ?? null)
    const source = imageSource(item, uploaded !== null || address !== null)
    if (source === "screenshot" && options.hasBudget()) {
      const screenshot = await siteScreenshot(url.toString())
      if (screenshot) return screenshot
    }
    if (source !== "auto") {
      const own = uploaded ?? (await firstEmbeddableImage([address], THUMBNAIL_MAX_BYTES, hasImageBudget))
      if (own) return own
    }
    const preview = (await readPage())?.imageUrl ?? null
    return firstEmbeddableImage([preview], THUMBNAIL_MAX_BYTES, hasImageBudget)
  }
  const thumbnail = need.image && options.showThumbnail ? await picture() : null
  const icon = need.icon
    ? await firstEmbeddableImage([meta?.iconUrl ?? null, faviconUrl(domain, 128)], ICON_MAX_BYTES, hasImageBudget)
    : null
  // The picture may have been what made the page be read
  const read = page ? await page : null

  return {
    url: url.toString(),
    domain,
    title: manualTitle || read?.title || domain,
    description: options.showDescription ? manualDescription || read?.description || null : null,
    thumbnail,
    favicon: null,
    icon,
    color: read?.themeColor ?? null,
  }
}

async function resolveWebsite(url: URL, item: WebsiteConfigItem, options: ResolveOptions): Promise<WebsiteEntry> {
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
  const screenshot =
    options.showThumbnail && source === "screenshot" && options.hasBudget()
      ? await siteScreenshot(url.toString())
      : null
  // Only a site with a screenshot has the longer limit for its images.
  const hasImageBudget = source === "screenshot" ? options.hasImageBudget : options.hasBudget
  const candidates =
    source === "auto"
      ? [meta?.imageUrl ?? null, meta?.iconUrl ?? null]
      : [manualImage, meta?.imageUrl ?? null, meta?.iconUrl ?? null]
  const ready = screenshot ?? (source === "auto" ? null : uploadedImage)
  const thumbnail = options.showThumbnail
    ? (ready ?? (await firstEmbeddableImage(candidates, THUMBNAIL_MAX_BYTES, hasImageBudget)))
    : null

  const favicon = await firstEmbeddableImage([faviconUrl(domain, 64)], FAVICON_MAX_BYTES, hasImageBudget)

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

  const drawingStyle = drawingStyleOf(readOption(config, "websites_variant", "grid"))
  // Before any request: a drawing that cannot be read draws nothing whatever is fetched
  if (drawingStyle) {
    for (const { url, item } of entries) {
      forSite(url.hostname.replace(/^www\./, ""), () => parseSiteDrawing(item, drawingStyle))
    }
  }

  const startedAt = Date.now()
  const options = {
    autofill: readOption<boolean>(config, "websites_autofill", true) !== false,
    showThumbnail: readOption<boolean>(config, "websites_show_thumbnail", true) !== false,
    showDescription: readOption<boolean>(config, "websites_show_description", true) !== false,
    hasBudget: () => Date.now() - startedAt < NETWORK_BUDGET_MS,
    hasImageBudget: () => Date.now() - startedAt < IMAGES_BUDGET_MS,
  }

  const resolved = await mapWithConcurrency(entries, FETCH_CONCURRENCY, ({ url, item }) =>
    drawingStyle ? resolveDrawnWebsite(url, item, drawingStyle, options) : resolveWebsite(url, item, options)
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
