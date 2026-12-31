/**
 * What the pages of the person's sites say, for the editor to draw them: the Websites card in
 * the banner and pill styles. From POST /api/drawing-values, in memory only.
 */

import { create } from "zustand"
import {
  MAX_WEBSITES,
  normalizeUrl,
  pictureChoice,
  sanitizeItems,
  type SitePage,
} from "@weeb/weeb-plugins/plugins/websites/items"
import { apiPost } from "@/lib/api/client"

export interface SiteState {
  status: "loading" | "ready" | "failed"
  page: SitePage
}

/** A site as the card's options have it. */
type Item = Parameters<typeof pictureChoice>[0]

/** How long after the last change of an address it is asked for. */
export const RETYPE_MS = 1000

export const useSitePagesStore = create<{
  /** The sites of the card as it is, by address. */
  sites: Record<string, SiteState>
  /** Of the ones that are ready. */
  pages: Record<string, SitePage>
}>(() => ({ sites: {}, pages: {} }))

interface Wanted {
  url: string
  /** The address and what decides its picture: what an answer depends on. */
  key: string
  item: { url: string; image_source: string; image?: string }
}

const answers = new Map<string, SitePage>()
const failed = new Set<string>()
const asking = new Set<string>()
const NO_PAGE: SitePage = {}
let wanted: Wanted[] = []
let timer: ReturnType<typeof setTimeout> | undefined
let loaded = false

/** The valid addresses, with what is sent of each: never an uploaded picture. */
function read(items: Item[]): Wanted[] {
  return sanitizeItems(items, MAX_WEBSITES).map(({ url, item }) => {
    const { source, address } = pictureChoice(item)
    // The editor takes no screenshot: it shows the page's preview
    const image_source = source === "screenshot" ? "auto" : source
    const image = image_source === "custom" ? address : null
    const href = url.toString()
    return {
      url: href,
      key: JSON.stringify([href, image_source, image]),
      item: { url: href, image_source, ...(image ? { image } : {}) },
    }
  })
}

/** Changes when what would be asked changes. */
export const siteKeys = (items: Item[]): string => JSON.stringify(read(items).map((site) => site.key))

function show() {
  const before = useSitePagesStore.getState().pages
  const sites: Record<string, SiteState> = {}
  const pages: Record<string, SitePage> = {}
  for (const { url, key } of wanted) {
    const page = answers.get(key)
    sites[url] = page ? { status: "ready", page } : { status: failed.has(key) ? "failed" : "loading", page: NO_PAGE }
    if (page) pages[url] = page
  }
  const same =
    Object.keys(before).length === Object.keys(pages).length &&
    Object.entries(pages).every(([url, page]) => before[url] === page)
  useSitePagesStore.setState({ sites, pages: same ? before : pages })
}

async function ask() {
  const unknown = wanted.filter(({ key }) => !answers.has(key) && !failed.has(key) && !asking.has(key))
  if (unknown.length === 0) return
  for (const { key } of unknown) asking.add(key)
  try {
    const { values } = await apiPost<{ values: Record<string, SitePage> }>("/api/drawing-values", {
      plugin: "websites",
      config: { websites_items: unknown.map(({ item }) => item) },
    })
    for (const { url, key } of unknown) {
      const page = values[url]
      if (page) answers.set(key, page)
      else failed.add(key)
    }
  } catch (error) {
    console.error("Could not read the pages of the sites:", error)
    for (const { key } of unknown) failed.add(key)
  }
  for (const { key } of unknown) asking.delete(key)
  show()
}

/**
 * Asks, in one request, for the sites not known yet: at once the first time, afterwards when
 * the addresses have stopped changing. `again` asks at once, for the ones that failed too.
 */
export function loadSitePages(items: Item[], { again = false } = {}) {
  wanted = read(items)
  clearTimeout(timer)
  if (again) for (const { key } of wanted) failed.delete(key)
  show()
  if (again || !loaded) void ask()
  else timer = setTimeout(() => void ask(), RETYPE_MS)
  loaded = true
}

export function useSitePage(url: string): SiteState | undefined {
  return useSitePagesStore((state) => state.sites[normalizeUrl(url)?.toString() ?? ""])
}

export const useSitePages = (): Record<string, SitePage> => useSitePagesStore((state) => state.pages)

/** For tests: as if the page had just been loaded. */
export function resetSitePages() {
  clearTimeout(timer)
  for (const set of [answers, failed, asking]) set.clear()
  wanted = []
  loaded = false
  useSitePagesStore.setState({ sites: {}, pages: {} })
}
