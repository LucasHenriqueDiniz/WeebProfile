import { jikanEdgeGet } from "./api-client"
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

/**
 * Asks only for what the sections draw. Until 12/2026 both were fetched for every card and
 * either one failing refused the whole card, so a bot challenge on the favorites page froze
 * cards that show nothing but statistics. What was not asked for comes back empty.
 */
export async function fetchFullProfile(username: string, sections: string[]): Promise<MalProfileResponse> {
  const user = encodeURIComponent(username)
  const wanted = profileResourcesFor(sections)
  const [favorites, statistics] = await Promise.allSettled([
    wanted.favorites ? fetchEdgeFavorites(user) : NO_FAVORITES,
    wanted.statistics ? fetchEdgeStatistics(user) : { anime: mapStatistics({}), manga: mapStatistics({}) },
  ])
  // The favorites first: when both fail, theirs is the one that will not pass by itself, and
  // the dashboard tells the person to turn them off.
  if (favorites.status === "rejected") throw favorites.reason
  if (statistics.status === "rejected") throw statistics.reason
  return { favorites: favorites.value, statistics: statistics.value }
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
