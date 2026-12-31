/**
 * What a MyAnimeList drawing can write, and what is asked for it: the sections the data comes
 * from, how many favorites, and whether their title pages are read.
 */
import {
  type DrawingUse,
  type DrawingValues,
  itemsToFetch,
  type ListFields,
  MAX_DRAWN_ITEMS,
} from "../../shared/custom"
import { DEFAULT_FAVORITES_MAX } from "../constants"
import type { MyAnimeListConfig, MyAnimeListData } from "../types"

const first = <T>(items: T[] | undefined): T[] | undefined => items?.slice(0, MAX_DRAWN_ITEMS)

/** The year the list says, 0 for none, else the one of the title's page, if something else had it read. */
const year = (item: { start_year?: number | null; year?: number | null }): string | undefined => {
  const known = item.start_year || item.year
  return known ? String(known) : undefined
}

export function myAnimeListValues(config: MyAnimeListConfig, data: Partial<MyAnimeListData>): DrawingValues {
  const anime = data.statistics?.anime
  const manga = data.statistics?.manga
  const full = data.favorites_full
  const person = (item: { name: string; image: string | null }) => ({ name: item.name, image: item.image })

  return {
    name: config.username,
    anime_completed: anime?.completed,
    anime_watching: anime?.watching,
    anime_planned: anime?.plan_to_watch,
    episodes: anime?.episodes_watched,
    days_watched: anime?.days_watched,
    anime_score: anime?.mean_score,
    manga_completed: manga?.completed,
    manga_reading: manga?.reading,
    chapters: manga?.chapters_read,
    volumes: manga?.volumes_read,
    manga_score: manga?.mean_score,
    favorites: first(full?.anime)?.map((item) => ({
      title: item.title,
      cover: item.image,
      year: year(item),
      score: item.score,
      episodes: item.episodes,
    })),
    manga_favorites: first(full?.manga)?.map((item) => ({
      title: item.title,
      cover: item.image,
      year: year(item),
      score: item.score,
      chapters: item.chapters,
    })),
    characters: first(data.favorites?.characters)?.map(person),
    people: first(data.favorites?.people)?.map(person),
    last: first(data.last_updated?.anime)?.map((item) => ({
      title: item.title,
      cover: item.image,
      status: item.status,
      seen: item.episodes_seen,
      total: item.episodes_total,
    })),
  }
}

export const myAnimeListItems: ListFields = {
  favorites: ["title", "cover", "year", "score", "episodes"],
  manga_favorites: ["title", "cover", "year", "score", "chapters"],
  characters: ["name", "image"],
  people: ["name", "image"],
  last: ["title", "cover", "status", "seen", "total"],
}

const STATISTICS = [
  "anime_completed",
  "anime_watching",
  "anime_planned",
  "episodes",
  "days_watched",
  "anime_score",
  "manga_completed",
  "manga_reading",
  "chapters",
  "volumes",
  "manga_score",
]

/** What only a title's own page says: one request per favorite. */
const DETAILS = ["score", "episodes", "chapters"]

const FAVORITES = [
  { list: "favorites", section: "anime_favorites", max: "anime_favorites_max" },
  { list: "manga_favorites", section: "manga_favorites", max: "manga_favorites_max" },
  { list: "characters", section: "character_favorites", max: "character_favorites_max" },
  { list: "people", section: "people_favorites", max: "people_favorites_max" },
] as const

const LIST_STYLES = {
  anime_favorites: "anime_favorites_list_style",
  manga_favorites: "manga_favorites_list_style",
} as const

export function myAnimeListFetchConfig<T extends MyAnimeListConfig>(config: T, use: DrawingUse): T {
  const next: MyAnimeListConfig = { ...config }
  const sections = new Set(config.sections)

  if (STATISTICS.some((name) => use.names.has(name))) sections.add("statistics")
  if (use.names.has("last")) sections.add("last_activity")

  // A card with its own favorites says that they are refused, as it did without a drawing
  const cardHasFavorites = FAVORITES.some(({ section }) => config.sections.includes(section))

  for (const { list, section, max } of FAVORITES) {
    if (!use.names.has(list)) continue
    if (!cardHasFavorites) next.favorites_or_best = true
    const shown = config.sections.includes(section)
    sections.add(section)
    next[max] = itemsToFetch(
      use.items(list),
      shown ? (config[max] ?? config.favorites_max ?? DEFAULT_FAVORITES_MAX) : undefined
    )
    if (section === "anime_favorites" || section === "manga_favorites") {
      // The card's own list keeps its style when the drawing needs nothing from the pages
      if (DETAILS.some((field) => use.fields(list).has(field))) next[LIST_STYLES[section]] = "detailed"
      else if (!shown) next[LIST_STYLES[section]] = "simple"
    }
  }

  return { ...next, sections: [...sections] } as T
}
