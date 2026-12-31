import { MAX_DRAWN_ITEMS } from "../../shared/custom"
import { jikanEdgeGet, JikanEdgeError } from "./api-client"
import { detailKey, type EdgeMediaDetail } from "./favorite-details"
import type { AnimeStatistics, MangaStatistics } from "../types"

/**
 * One favorite from `/v1/users/:username/favorites`. jikan-edge names its fields in
 * camelCase (`malId`, `startYear`, `imageUrl`); `mal_id`, `start_year` and `images.jpg`
 * are Jikan v4's names. Reading only `mal_id` left every real favorite without an id,
 * so each link pointed at `/anime/undefined` and no detail could be looked up.
 */
export type EdgeFavorite = {
  malId?: number
  mal_id?: number
  title?: string
  name?: string
  url?: string
  type?: string
  startYear?: number | null
  start_year?: number | null
  imageUrl?: string | null
  images?: { jpg?: { small_image_url?: string; image_url?: string } }
}
export type EdgeFavorites = {
  anime: EdgeFavorite[]
  manga: EdgeFavorite[]
  characters: EdgeFavorite[]
  people: EdgeFavorite[]
}
type EdgeEnvelope<T> = {
  data: T
  meta: {
    stale?: boolean
    refreshFailed?: boolean
    fetchedAt?: string
    pagination?: { page: number; limit: number; total: number; hasNextPage: boolean }
  }
}
export type EdgeListItem = {
  malId: number
  title: string
  imageUrl: string | null
  status: string | null
  score: number | null
  progress: number | null
  total: number | null
  updatedAt: string | null
}

export interface MalProfileResponse {
  favorites: EdgeFavorites
  /** Given when the titles of the lists stand in for the favorites: their pages need no reading. */
  details?: Map<string, EdgeMediaDetail>
  statistics: { anime: AnimeStatistics; manga: MangaStatistics }
}

function mapStatistics(value: Record<string, number | null | undefined>): AnimeStatistics & MangaStatistics {
  return {
    days_watched: value.daysWatched ?? null,
    days_read: value.daysRead ?? null,
    mean_score: value.meanScore ?? null,
    watching: value.watching ?? null,
    reading: value.reading ?? null,
    completed: value.completed ?? null,
    on_hold: value.onHold ?? null,
    dropped: value.dropped ?? null,
    plan_to_watch: value.planToWatch ?? null,
    plan_to_read: value.planToRead ?? null,
    total_entries: value.totalEntries ?? null,
    rewatched: value.rewatched ?? null,
    reread: value.reread ?? null,
    episodes_watched: value.episodesWatched ?? null,
    chapters_read: value.chaptersRead ?? null,
    volumes_read: value.volumesRead ?? null,
  }
}

const FAVORITES_SECTIONS = ["anime_favorites", "manga_favorites", "character_favorites", "people_favorites"]
const STATISTICS_SECTIONS = ["statistics", "statistics_simple", "anime_bar", "manga_bar"]

const NO_FAVORITES: EdgeFavorites = { anime: [], manga: [], characters: [], people: [] }

/** Which of the two profile resources the card's sections draw. */
function profileResourcesFor(sections: string[]): { favorites: boolean; statistics: boolean } {
  return {
    favorites: sections.some((section) => FAVORITES_SECTIONS.includes(section)),
    statistics: sections.some((section) => STATISTICS_SECTIONS.includes(section)),
  }
}

/**
 * `refreshFailed` with data means jikan-edge kept the copy it had. For favorites that copy
 * is what the last good card already shows, and MyAnimeList can keep refusing the page for
 * weeks, so it is used. It throws when there is no copy at all.
 */
async function fetchEdgeFavorites(user: string): Promise<EdgeFavorites> {
  const { data, meta } = await jikanEdgeGet<EdgeEnvelope<EdgeFavorites | null>>(`/v1/users/${user}/favorites`)
  if (!data) throw new Error("Jikan Edge returned no favorites")
  if (meta.refreshFailed) console.warn(`[MyAnimeList] Using favorites saved at ${meta.fetchedAt ?? "an unknown time"}`)
  return data
}

async function fetchEdgeStatistics(user: string): Promise<MalProfileResponse["statistics"]> {
  const { data, meta } = await jikanEdgeGet<
    EdgeEnvelope<{ anime: Record<string, number | null>; manga: Record<string, number | null> }>
  >(`/v1/users/${user}/statistics`)
  if (meta.refreshFailed) throw new Error("Jikan Edge returned refreshFailed data")
  return { anime: mapStatistics(data.anime), manga: mapStatistics(data.manga) }
}

const LIST_PAGE = 300
/**
 * Pages of a list that are read to find its best scored titles. jikan-edge allows 30 requests in
 * 10 s for all of the generator's together. A list comes by title, so of a longer one the pages
 * are taken evenly, from its first title to its last.
 */
const LIST_PAGES = 4

interface Best {
  titles: EdgeFavorite[]
  details: Array<[string, EdgeMediaDetail]>
}

/** The titles the person scored highest, the latest first among equals. */
async function bestOfList(username: string, media: "anime" | "manga"): Promise<Best> {
  const first = await fetchMediaList(username, media, 1, LIST_PAGE)
  const last = Math.ceil((first.meta.pagination?.total ?? 0) / LIST_PAGE)
  const more = Math.max(0, Math.min(LIST_PAGES, last) - 1)
  const pages = Array.from({ length: more }, (_, i) => 1 + Math.round(((i + 1) * (last - 1)) / more))
  const rest = await Promise.all(pages.map((page) => fetchMediaList(username, media, page, LIST_PAGE)))
  const best = [first, ...rest]
    .flatMap(({ data }) => data)
    .filter(({ status }) => !status?.startsWith("plan to"))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
    .slice(0, MAX_DRAWN_ITEMS)
  return {
    titles: best.map(({ malId, title, imageUrl }) => ({ malId, title, imageUrl })),
    details: best.map(({ malId, score, total }) => [
      detailKey(media, malId),
      { score, [media === "anime" ? "episodes" : "chapters"]: total },
    ]),
  }
}

/**
 * For a drawing: where MyAnimeList refuses the favorites page and jikan-edge has no copy, which
 * is every account it had not read before 7/12/2026, the best of the lists stand in.
 */
async function favoritesOrBest(
  username: string,
  sections: string[]
): Promise<Pick<MalProfileResponse, "favorites" | "details">> {
  try {
    return { favorites: await fetchEdgeFavorites(encodeURIComponent(username)) }
  } catch (error) {
    // Any other failure may pass by itself, and the card keeps its last image meanwhile
    if (!(error instanceof JikanEdgeError && error.code === "UPSTREAM_SUSPICIOUS")) throw error
    const wanted = (["anime", "manga"] as const).filter((media) => sections.includes(`${media}_favorites`))
    if (wanted.length === 0) throw error
    const lists = await Promise.allSettled(wanted.map((media) => bestOfList(username, media)))
    const failures = lists.flatMap((list) => (list.status === "rejected" ? [list.reason] : []))
    if (failures.length === lists.length) throw failures[0]
    // Only a list kept private may come out empty: another failure may pass, and half an answer is none
    const passing = failures.find((reason) => !(reason instanceof JikanEdgeError && reason.code === "PRIVATE_PROFILE"))
    if (passing) throw passing
    const read = lists.map((list) => (list.status === "fulfilled" ? list.value : null))
    return {
      favorites: { ...NO_FAVORITES, ...Object.fromEntries(wanted.map((media, i) => [media, read[i]?.titles ?? []])) },
      details: new Map(read.flatMap((list) => list?.details ?? [])),
    }
  }
}

/**
 * Asks only for what the sections draw. Until 12/2026 both were fetched for every card and
 * either one failing refused the whole card, so a bot challenge on the favorites page froze
 * cards that show nothing but statistics. What was not asked for comes back empty.
 * `orBest`: see `favoritesOrBest`.
 */
export async function fetchFullProfile(
  username: string,
  sections: string[],
  orBest = false
): Promise<MalProfileResponse> {
  const user = encodeURIComponent(username)
  const wanted = profileResourcesFor(sections)
  const [favorites, statistics] = await Promise.allSettled([
    !wanted.favorites
      ? { favorites: NO_FAVORITES }
      : orBest
        ? favoritesOrBest(username, sections)
        : fetchEdgeFavorites(user).then((favorites) => ({ favorites })),
    wanted.statistics ? fetchEdgeStatistics(user) : { anime: mapStatistics({}), manga: mapStatistics({}) },
  ])
  // The favorites first: when both fail, theirs is the one that will not pass by itself, and
  // the dashboard tells the person to turn them off.
  if (favorites.status === "rejected") throw favorites.reason
  if (statistics.status === "rejected") throw statistics.reason
  return { ...favorites.value, statistics: statistics.value }
}

/** Reads a single, caller-selected page. The plugin never fans this out into catalog requests. */
export async function fetchMediaList(
  username: string,
  media: "anime" | "manga",
  page = 1,
  limit = 100
): Promise<EdgeEnvelope<EdgeListItem[]>> {
  const safePage = Math.max(1, Math.floor(page))
  const safeLimit = Math.min(300, Math.max(1, Math.floor(limit)))
  return jikanEdgeGet<EdgeEnvelope<EdgeListItem[]>>(
    `/v1/users/${encodeURIComponent(username)}/${media}list?page=${safePage}&limit=${safeLimit}`
  )
}
