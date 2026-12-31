/** The drawings of a card's sites, and the rows the card lays them in. */
import { type CustomDrawing, drawCustom } from "../../shared/custom/draw"
import { MAX_WEBSITES } from "../plugin.metadata"
import { readItems, readOption, sanitizeItems } from "../services/items"
import type { WebsiteConfigItem, WebsiteEntry, WebsitesConfig, WebsitesData } from "../types"
import { drawingStyleOf, forSite, siteDrawing, websitesDrawings } from "./index"

export const cardWidthOf = (size: unknown): number => (size === "full" ? 830 : 415)

export interface DrawnSite {
  site: WebsiteEntry
  /** At its natural size, as its tile has it. */
  drawing: CustomDrawing
  narrow?: CustomDrawing
  /** As the card shows it: shrunk to the card's width when it is wider. */
  shown: CustomDrawing
}

const drawn = new WeakMap<object, { key: string; sites: DrawnSite[] }>()

/** Each site's drawing, drawn once per data object (render, calculateHeight and tiles ask for it). */
export function drawSites(config: WebsitesConfig, data: WebsitesData, size: unknown): DrawnSite[] {
  const style = drawingStyleOf(readOption(config, "websites_variant", "grid")) ?? "banner"
  const cardWidth = cardWidthOf(size)
  const remoteImages = config.previewImages === true
  const items = new Map<string, WebsiteConfigItem>(
    sanitizeItems(readItems(config), MAX_WEBSITES).map(({ url, item }) => [url.toString(), item])
  )
  const sites = data.websites ?? []
  const chosen = sites.map((site) => siteDrawing(items.get(site.url) ?? { url: site.url }, style))
  const key = JSON.stringify([cardWidth, remoteImages, chosen])
  const known = drawn.get(data)
  if (known && known.key === key) return known.sites

  const result = sites.map((site, index) =>
    forSite(site.domain, () => {
      const { text, narrow, fields } = chosen[index]!
      const values = websitesDrawings.values(site)
      const scope = `c_websites_${index}`
      const input = { text, fields, values, scope, remoteImages }
      const drawing = drawCustom(input)
      return {
        site,
        drawing,
        ...(narrow === undefined ? {} : { narrow: drawCustom({ ...input, text: narrow, scope: `${scope}_narrow` }) }),
        shown: drawing.width > cardWidth ? drawCustom({ ...input, width: cardWidth }) : drawing,
      }
    })
  )
  drawn.set(data, { key, sites: result })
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
