import { chosenDrawing, CUSTOM_SECTION, drawCustom, drawingGap } from "@weeb/weeb-plugins/custom"
import { getFontCssClient } from "@weeb/weeb-plugins/styles"
import { getDefaultThemeVariables, getTerminalThemeVariables } from "@weeb/weeb-plugins/themes/theme-utils"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { flattenSectionConfigs } from "@weeb/weeb-plugins/plugins/flatten-config"
import { readSampleValues } from "@/lib/preview/sample-values"
import { demoSitePages } from "./site-pages"

type Style = "default" | "terminal"
interface Part {
  height: number
  /** The markup that goes at this height. */
  at: (y: number) => string
}

interface CardPlugin {
  plugin: string
  sections: string[]
  /** The plugin's config, which says what its drawing is. */
  config?: object
}

/**
 * One SVG out of the sections of a card, one under the other: what a card made in the
 * demonstration shows, where the real site publishes what the generator drew. A drawing is
 * drawn with the sample data and the sites of Websites with invented pages; every other section
 * is its example image.
 */
export async function composeCard(plugins: CardPlugin[], style: Style, size: "half" | "full"): Promise<string> {
  const width = size === "full" ? 830 : 415
  const gap = drawingGap(plugins.map(({ sections }) => ({ enabled: true, sections })))
  let drawings = false
  const found = await Promise.all(
    plugins.flatMap(({ plugin, sections, config = {} }) =>
      sections.map(async (section) => {
        if (section === CUSTOM_SECTION) {
          const drawing = await drawn(plugin, config, style, size, gap)
          if (drawing) {
            drawings = true
            return drawing
          }
        }
        if (plugin === "websites" && section === "websites") {
          const sites = await drawnSites(config, style, size)
          if (sites) {
            drawings = true
            return sites
          }
        }
        return picture(plugin, section, style, width)
      })
    )
  )
  let body = ""
  let y = 0
  for (const part of found) {
    if (!part) continue
    body += part.at(y)
    y += part.height
  }
  const fonts = drawings ? await poppins() : ""
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${y || 60}">${fonts}${body}</svg>`
  // The "#" keeps the address valid when the pages add "?v=…" to it.
  return `${URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))}#`
}

async function picture(plugin: string, section: string, style: Style, width: number): Promise<Part | null> {
  const box = SECTION_PREVIEWS[plugin]?.[section]?.[style] ?? SECTION_PREVIEWS[plugin]?.[section]?.default
  const file = box && (await fetch(`/previews/${plugin}/${style}/${section}.svg`))
  const text = file?.ok ? await file.text() : ""
  if (!box || !text.startsWith("<svg")) return null
  const height = Math.round((box[1] * width) / box[0])
  return {
    height,
    at: (y) =>
      text.replace(/^<svg([^>]*)>/, (_, attributes: string) => `<svg${placed(attributes, box, width, height, y)}>`),
  }
}

/** The theme's colors by the names a drawing reads, which are the default style's. */
function colors(style: Style): string {
  const variables: Record<string, string> =
    style === "terminal" ? { ...getTerminalThemeVariables("default") } : { ...getDefaultThemeVariables("default") }
  return Object.entries(variables)
    .map(([name, value]) => `${name.replace("--terminal-color-", "--default-color-")}:${value}`)
    .join(";")
    .replace(/"/g, "'")
}

/** `null` when the plugin has no drawing, or this one cannot be drawn. */
async function drawn(
  plugin: string,
  config: object,
  style: Style,
  size: "half" | "full",
  gap: number
): Promise<Part | null> {
  try {
    const { PluginManager } = await import("@weeb/weeb-plugins/plugins/manager")
    const source = PluginManager.getInstance().get(plugin)?.custom
    if (!source) return null
    const { text, fields } = chosenDrawing(flattenSectionConfigs(plugin, config), source.designs, size)
    const values = await readSampleValues(plugin, config, { embedded: true })
    const width = size === "full" ? 830 : 415
    const { svg, height } = drawCustom({ text, fields, values, scope: `c_${plugin}`, width })
    const tall = height + 2 * gap
    return {
      height: tall,
      at: (y) =>
        `<g transform="translate(0 ${y})" style="${colors(style)};font-family:Poppins,sans-serif">` +
        `<rect width="${width}" height="${tall}" fill="var(--default-color-background)"/>` +
        `<g transform="translate(0 ${gap})">${svg}</g></g>`,
    }
  } catch (error) {
    console.error(`Could not draw the drawing of ${plugin}:`, error)
    return null
  }
}

/** The title over the sites and the space under it, as the card has them. */
const TITLE = { height: 40, gap: 10 }

/** The sites of a card that draws each one, in its rows; `null` in the other styles. */
async function drawnSites(config: object, style: Style, size: "half" | "full"): Promise<Part | null> {
  const flat = flattenSectionConfigs("websites", config)
  if (flat.websites_variant !== "banner" && flat.websites_variant !== "pill") return null
  try {
    const { PluginManager } = await import("@weeb/weeb-plugins/plugins/manager")
    const { drawingRows, drawSites, DRAWING_GAP } = await import("@weeb/weeb-plugins/plugins/websites/drawings")
    const card = { ...flat, enabled: true, sections: ["websites"] }
    // Without an address the card shows the sample's sites
    const sample = await PluginManager.getInstance().get("websites")!.fetchData(card, true)
    const previewSites = await demoSitePages(flat.websites_items)
    const sites = drawSites({ ...card, previewSites }, sample as never, size)
    const width = size === "full" ? 830 : 415
    const { rows, height } = drawingRows(
      sites.map((each) => each.shown),
      width
    )
    const title = style === "default" && !flat.websites_hide_title
    const top = title ? TITLE.height + TITLE.gap : 0

    let body = title
      ? `<text x="16" y="26" font-size="18" font-weight="600" fill="var(--default-color-highlight)">` +
        `${escapeText(String(flat.websites_title || "Websites"))}</text>`
      : ""
    let y = top
    for (const row of rows) {
      const taken = row.drawings.reduce((sum, each) => sum + each.width, 0) + (row.drawings.length - 1) * DRAWING_GAP
      let x = (width - taken) / 2
      for (const each of row.drawings) {
        const down = y + (row.height - each.height) / 2
        body += `<svg x="${x}" y="${down}" width="${each.width}" height="${each.height}">${each.svg}</svg>`
        x += each.width + DRAWING_GAP
      }
      y += row.height + DRAWING_GAP
    }
    const tall = top + height
    return {
      height: tall,
      at: (from) =>
        `<g transform="translate(0 ${from})" style="${colors(style)};font-family:Poppins,sans-serif">` +
        `<rect width="${width}" height="${tall}" fill="var(--default-color-background)"/>${body}</g>`,
    }
  } catch (error) {
    console.error("Could not draw the drawings of the sites:", error)
    return null
  }
}

const escapeText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;")

/** The drawings' font inside the file, since an image loads nothing; the system's when it cannot be had. */
async function poppins(): Promise<string> {
  let css = getFontCssClient(["poppins-400", "poppins-500", "poppins-600", "poppins-700"], "/api/fonts")
  try {
    for (const [, url] of css.matchAll(/url\(([^)]+)\)/g)) {
      const file = await fetch(url!)
      if (!file.ok || !file.headers.get("content-type")?.startsWith("font/")) return ""
      const bytes = new Uint8Array(await file.arrayBuffer())
      let binary = ""
      for (let at = 0; at < bytes.length; at += 0x8000)
        binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
      css = css.replace(url!, `data:font/woff2;base64,${btoa(binary)}`)
    }
  } catch {
    return ""
  }
  return `<style>${css}</style>`
}

function placed(attributes: string, box: readonly [number, number], width: number, height: number, y: number): string {
  const kept = attributes.replace(/\s(width|height|x|y|viewBox)="[^"]*"/g, "")
  return `${kept} x="0" y="${y}" width="${width}" height="${height}" viewBox="0 0 ${box[0]} ${box[1]}"`
}
