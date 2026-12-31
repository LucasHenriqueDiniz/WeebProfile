/** The drawings of a card's sites, and the rows the card lays them in. */
import { type CustomDrawing, drawCustom } from "../../shared/custom/draw"
import {
  cardOptions,
  MAX_WEBSITES,
  pictureChoice,
  readItems,
  readOption,
  sanitizeItems,
  siteTexts,
} from "../services/items"
import type { SitePage, WebsiteConfigItem, WebsiteEntry, WebsitesConfig, WebsitesData } from "../types"
import { drawingStyleOf, forSite, siteDrawing, websitesDrawings } from "./index"

// What the editor draws one site with, outside the card
export { drawingStyleOf, siteDrawing, siteNeeds, websitesDrawings } from "./index"
export { websiteItems, websiteValues } from "./variables"

export const cardWidthOf = (size: unknown): number => (size === "full" ? 830 : 415)

export interface DrawnSite {
  site: WebsiteEntry
  /** At its natural size, as its tile has it. */
  drawing: CustomDrawing
  /** Draws the phone's. Apart, because the card is whole without one that cannot be drawn. */
  narrow?: () => CustomDrawing
  /** As the card shows it: shrunk to the card's width when it is wider. */
  shown: CustomDrawing
}

const drawn = new WeakMap<object, { key: string; sites: DrawnSite[] }>()

/** Enough to tell one picture from another without writing it in the key. */
const short = (picture: string) => `${picture.length}:${picture.slice(0, 64)}${picture.slice(-64)}`

/**
 * A site as the editor draws it, from what was typed and what its page says; `typed` is what of
 * it is not in the page.
 */
export function editorSite(
  url: URL,
  item: WebsiteConfigItem,
  page: SitePage,
  options: ReturnType<typeof cardOptions>
): { site: WebsiteEntry; typed: unknown[] } {
  // Without autofill a card reads no page, only the address of an image of the person's own
  const read = options.autofill ? page : {}
  const { source, uploaded, address } = pictureChoice(item)
  const own = source === "custom" ? uploaded : null
  const fetched =
    options.autofill || source === "screenshot" || (source === "custom" && address) ? page.image : undefined
  const texts = siteTexts(url, item, read, options.showDescription)
  return {
    site: {
      ...texts,
      thumbnail: options.showThumbnail ? (own ?? fetched ?? null) : null,
      favicon: null,
      icon: page.icon ?? null,
      color: read.color ?? null,
    },
    typed: [texts, source, address, options.showThumbnail, options.autofill, own && short(own)],
  }
}

/**
 * In the editor, the person's sites with what their pages say (`previewSites`); null elsewhere,
 * and while no address is written, which leaves the data's sites. `typed` is what of them is
 * not in `previewSites`.
 */
function personSites(config: WebsitesConfig): { sites: WebsiteEntry[]; typed: unknown[] } | null {
  const pages = config.previewSites
  if (!pages || typeof pages !== "object") return null
  const options = cardOptions(config)
  const entries = sanitizeItems(readItems(config), options.max)
  if (entries.length === 0) return null

  const typed: unknown[] = []
  const sites = entries.map(({ url, item }) => {
    const each = editorSite(url, item, pages[url.toString()] ?? {}, options)
    typed.push(each.typed)
    return each.site
  })
  return { sites, typed }
}

/**
 * Each site's drawing, drawn once per data object, or once per `previewSites` in the editor
 * (render, calculateHeight and tiles ask for it).
 */
export function drawSites(config: WebsitesConfig, data: WebsitesData, size: unknown): DrawnSite[] {
  const style = drawingStyleOf(readOption(config, "websites_variant", "grid")) ?? "banner"
  const cardWidth = cardWidthOf(size)
  const remoteImages = config.previewImages === true
  const items = new Map<string, WebsiteConfigItem>(
    sanitizeItems(readItems(config), MAX_WEBSITES).map(({ url, item }) => [url.toString(), item])
  )
  const person = personSites(config)
  const sites = person?.sites ?? data.websites ?? []
  const memo: object = person ? config.previewSites! : data
  const chosen = sites.map((site) => siteDrawing(items.get(site.url) ?? { url: site.url }, style))
  const key = JSON.stringify([cardWidth, remoteImages, chosen, person?.typed])
  const known = drawn.get(memo)
  if (known && known.key === key) return known.sites

  const result = sites.map((site, index) =>
    forSite(site.domain, () => {
      const { text, narrow, fields } = chosen[index]!
      const values = websitesDrawings.values(site)
      const scope = `c_websites_${index}`
      const input = { text, fields, values, scope, remoteImages }
      const drawing = drawCustom(input)
      const phone = narrow === undefined ? undefined : { ...input, text: narrow, scope: `${scope}_narrow` }
      return {
        site,
        drawing,
        ...(phone && { narrow: () => forSite(site.domain, () => drawCustom(phone)) }),
        shown: drawing.width > cardWidth ? drawCustom({ ...input, width: cardWidth }) : drawing,
      }
    })
  )
  drawn.set(memo, { key, sites: result })
  return result
}

/** The space between two drawings, in both directions. */
export const DRAWING_GAP = 8

export interface DrawingRow<T> {
  drawings: T[]
  height: number
}

/** Side by side, the next one under when it does not fit. The card and its height read this. */
export function drawingRows<T extends { width: number; height: number }>(
  drawings: T[],
  width: number
): { rows: Array<DrawingRow<T>>; height: number } {
  const rows: Array<DrawingRow<T>> = []
  let taken = 0
  for (const each of drawings) {
    const row = rows.at(-1)
    if (row && taken + DRAWING_GAP + each.width <= width) {
      row.drawings.push(each)
      row.height = Math.max(row.height, each.height)
      taken += DRAWING_GAP + each.width
    } else {
      rows.push({ drawings: [each], height: each.height })
      taken = each.width
    }
  }
  const height = rows.reduce((sum, row) => sum + row.height, 0) + Math.max(0, rows.length - 1) * DRAWING_GAP
  return { rows, height }
}
