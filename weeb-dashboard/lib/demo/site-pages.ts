import { pictureChoice, sanitizeItems, MAX_WEBSITES, type SitePage } from "@weeb/weeb-plugins/plugins/websites/items"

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

/** Which page an address got: always the same one, asked alone or in a list. */
const places = new Map<string, number>()

/** A page for each address of the list. */
export async function demoSitePages(items: unknown): Promise<Record<string, SitePage>> {
  const sites = sanitizeItems(
    Array.isArray(items) ? (items as Parameters<typeof pictureChoice>[0][]) : [],
    MAX_WEBSITES
  )
  const pages = sites.map(async ({ url }) => {
    const address = url.toString()
    if (!places.has(address)) places.set(address, places.size)
    const at = places.get(address)!
    const [icon, image] = await Promise.all([
      dataUri(ICONS[at % ICONS.length]!),
      dataUri(PICTURES[at % PICTURES.length]!),
    ])
    return [address, { ...PAGES[at % PAGES.length]!, icon, image }] as const
  })
  return Object.fromEntries(await Promise.all(pages))
}
