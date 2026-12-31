import {
  cardOptions,
  MAX_WEBSITES,
  readItems,
  sanitizeItems,
  siteTexts,
  type SitePage,
} from "@weeb/weeb-plugins/plugins/websites/items"
import { flattenSectionConfigs } from "@weeb/weeb-plugins/plugins/flatten-config"
import type { TileManifestEntry } from "@/lib/utils/tiles"

/** What the pages of the sites say in the demonstration, which reads no page: invented. */

const PAGES = [
  { title: "Sora's Garden", description: "Small experiments, grown slowly", color: "#2f9e57" },
  { title: "Pixel Diner", description: "A menu of tiny games made by hand", color: "#e8590c" },
  { title: "Night Notes", description: "What I learned after midnight", color: "#5b5bd6" },
  { title: "Paper Planes", description: "Tools that send one thing somewhere", color: "#0070f3" },
  { title: "Moon Market", description: "Stickers, prints and other small finds", color: "#8e4ec6" },
  { title: "Tea Log", description: "Every cup, and what it was like", color: "#0d9488" },
]
// Sora's own things, in turns
const ICONS = ["lollipop", "star", "musical_note", "rocket", "love", "bell"].map((name) => `/sora/props/${name}.png`)
const PICTURES = ["sora-welcome", "sora-playing-still", "sora_main-384"].map((name) => `/sora/${name}.webp`)

async function dataUri(path: string): Promise<string | undefined> {
  const type = path.endsWith(".png") ? "image/png" : "image/webp"
  try {
    const file = await fetch(path)
    if (!file.ok || !file.headers.get("content-type")?.startsWith(type)) return undefined
    const bytes = new Uint8Array(await file.arrayBuffer())
    let binary = ""
    for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
    return `data:${type};base64,${btoa(binary)}`
  } catch {
    return undefined
  }
}

/** Where the tab keeps which page each address got, for a reload and for the pages it opens. */
export const DEMO_PAGES = "weeb:demo:pages"

function keptPlaces(): Array<[string, number]> {
  try {
    return JSON.parse(sessionStorage.getItem(DEMO_PAGES) ?? "[]")
  } catch {
    return []
  }
}

/** Which page an address got: always the same one, asked alone or in a list. */
let places: Map<string, number> | undefined

function placeOf(address: string): number {
  places ??= new Map(keptPlaces())
  const known = places.get(address)
  if (known !== undefined) return known
  const place = places.size
  places.set(address, place)
  try {
    sessionStorage.setItem(DEMO_PAGES, JSON.stringify([...places]))
  } catch {
    // Without it, a reload may give the address another page
  }
  return place
}

/** A page for each address of the list. */
export async function demoSitePages(items: unknown): Promise<Record<string, SitePage>> {
  const sites = Array.isArray(items) ? (items as Parameters<typeof sanitizeItems>[0]) : []
  const pages = sanitizeItems(sites, MAX_WEBSITES).map(async ({ url }) => {
    const address = url.toString()
    const at = placeOf(address)
    const [icon, image] = await Promise.all([
      dataUri(ICONS[at % ICONS.length]!),
      dataUri(PICTURES[at % PICTURES.length]!),
    ])
    return [address, { ...PAGES[at % PAGES.length]!, icon, image }] as const
  })
  return Object.fromEntries(await Promise.all(pages))
}

/** What a README links to: each site of the card. None while the card has no site of its own. */
export async function demoSiteLinks(websites: object | undefined): Promise<TileManifestEntry[]> {
  const config: Parameters<typeof readItems>[0] = flattenSectionConfigs("websites", websites) ?? {}
  const { max, autofill, showDescription } = cardOptions(config)
  const pages = autofill ? await demoSitePages(readItems(config)) : {}
  const drawn = config.websites_variant === "banner" || config.websites_variant === "pill"
  return sanitizeItems(readItems(config), max).map(({ url, item }) => ({
    href: url.toString(),
    title: siteTexts(url, item, pages[url.toString()] ?? null, showDescription).title,
    layout: drawn ? "drawing" : "grid",
    ...(drawn && item.custom_design === "own" && item.custom_svg_narrow ? { variants: ["narrow" as const] } : {}),
  }))
}
