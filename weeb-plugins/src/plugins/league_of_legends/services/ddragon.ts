/**
 * Data Dragon: Riot's public files for champion names, art and item icons. No key.
 *
 * Kept like WoW Forever's icons: in this isolate's memory and in the plugin cache (R2 in
 * the generator). A version's files never change, so the version is part of their key.
 */

import { embedImageOrNull } from "../../../utils/image-to-base64"
import { pluginCacheGet, pluginCachePut } from "../../../utils/plugin-cache"
import type { ArtKind } from "../art-keys"
import type { LolChampion } from "../types"

const BASE = "https://ddragon.leagueoflegends.com"
const TIMEOUT_MS = 10_000

/** Largest of each kind seen: centered 140 KB, loading 70 KB, champion 45 KB, item 10 KB. */
const MAX_BYTES: Record<ArtKind | "profileicon", number> = {
  centered: 500_000,
  loading: 300_000,
  icon: 100_000,
  item: 50_000,
  profileicon: 100_000,
}

/** Characters of data URIs kept in memory per isolate: about 8 MB. */
const MEMORY_LIMIT = 8_000_000

const memory = new Map<string, string>()
let memorySize = 0
let champions: { version: string; byKey: ChampionMap } | null = null

/** Test hook: the memory outlives a test otherwise. */
export function clearDdragonMemory(): void {
  memory.clear()
  memorySize = 0
  champions = null
}

function remember(key: string, value: string): void {
  memorySize += value.length
  memory.set(key, value)
  for (const [oldest, kept] of memory) {
    if (memorySize <= MEMORY_LIMIT) break
    memory.delete(oldest)
    memorySize -= kept.length
  }
}

/** What one request may take: what is left of the card's time, up to TIMEOUT_MS. */
const timeLeft = (deadline: number): number => Math.min(TIMEOUT_MS, deadline - Date.now())

async function json<T>(path: string, what: string, deadline: number): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(Math.max(0, timeLeft(deadline))) })
  } catch {
    throw new Error(`League of Legends: Data Dragon could not be reached for the ${what}.`)
  }
  if (!response.ok) throw new Error(`League of Legends: Data Dragon failed on the ${what} (HTTP ${response.status}).`)
  return (await response.json()) as T
}

export async function latestVersion(deadline = Infinity): Promise<string> {
  const versions = await json<string[]>("/api/versions.json", "game version", deadline)
  const version = versions[0]
  if (!version) throw new Error("League of Legends: Data Dragon lists no game version.")
  return version
}

/** The champion's numeric id, as the Riot API sends it, to its Data Dragon id and name. */
export type ChampionMap = Record<string, LolChampion>

interface ChampionFile {
  data: Record<string, { key: string; id: string; name: string }>
}

export async function championMap(version: string, deadline = Infinity): Promise<ChampionMap> {
  if (champions?.version === version) return champions.byKey
  const cacheKey = `league_of_legends/champions/${version}`
  let byKey: ChampionMap | null = null
  const cached = await pluginCacheGet(cacheKey)
  if (cached) {
    try {
      byKey = JSON.parse(cached) as ChampionMap
    } catch {
      // Unreadable: fetch it again below.
    }
  }
  if (!byKey) {
    const path = `/cdn/${version}/data/en_US/champion.json`
    const file = await json<ChampionFile>(path, "champion list", deadline)
    byKey = Object.fromEntries(Object.values(file.data).map(({ key, id, name }) => [key, { id, name }]))
    await pluginCachePut(cacheKey, JSON.stringify(byKey))
  }
  champions = { version, byKey }
  return byKey
}

/**
 * The champion of a match or a mastery entry. The numeric id wins: match-v5 writes
 * "FiddleSticks" where Data Dragon has "Fiddlesticks". A champion newer than the list
 * keeps the name the match gave, and its art simply does not load.
 */
export function championOf(map: ChampionMap, key: number, name?: string): LolChampion {
  return map[String(key)] ?? { id: name || `champion-${key}`, name: name || "New champion" }
}

/** A champion by the name a user typed: "miss fortune", "MissFortune" and "Miss Fortune" alike. */
export function findChampion(map: ChampionMap, typed: string): LolChampion | null {
  const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")
  const wanted = plain(typed)
  if (!wanted) return null
  return Object.values(map).find((c) => plain(c.name) === wanted || plain(c.id) === wanted) ?? null
}

export function imagePath(kind: ArtKind | "profileicon", id: string | number, version: string): string {
  if (kind === "centered" || kind === "loading") return `/cdn/img/champion/${kind}/${id}_0.jpg`
  if (kind === "icon") return `/cdn/${version}/img/champion/${id}.png`
  return `/cdn/${version}/img/${kind}/${id}.png`
}

export const imageUrl = (kind: ArtKind | "profileicon", id: string | number, version: string): string =>
  `${BASE}${imagePath(kind, id, version)}`

/**
 * An image as a data URI, or null: a card is drawn without a picture rather than not
 * drawn. A failure is not kept, so it is tried again next time. After the card's
 * deadline only a picture already kept is given.
 */
export async function ddragonImage(
  kind: ArtKind | "profileicon",
  id: string | number,
  version: string,
  deadline = Infinity
): Promise<string | null> {
  const key = `league_of_legends/img${imagePath(kind, id, version)}`
  const inMemory = memory.get(key)
  if (inMemory !== undefined) return inMemory
  const cached = await pluginCacheGet(key)
  if (cached) {
    remember(key, cached)
    return cached
  }
  const timeout = timeLeft(deadline)
  if (timeout <= 0) return null
  const dataUri = await embedImageOrNull(imageUrl(kind, id, version), {
    maxBytes: MAX_BYTES[kind],
    timeout,
    context: `league_of_legends/${kind}`,
  })
  if (!dataUri) return null
  remember(key, dataUri)
  await pluginCachePut(key, dataUri)
  return dataUri
}
