/**
 * What a Steam drawing can write, and what is asked for it. The Steam ID and the API key are
 * in essentialConfig, which never comes here.
 */
import {
  type DrawingUse,
  type DrawingValues,
  itemsToFetch,
  type ListFields,
  MAX_DRAWN_ITEMS,
} from "../../shared/custom"
import { hidesTotalPlaytime } from "../format-playtime"
import type { SteamConfig, SteamData, SteamGame } from "../types"

const oneDecimal = (minutes: number): number => Math.round(minutes / 6) / 10

/** The games with time in `minutesOf`, most played first, as the sections rank them. */
function ranked(
  games: SteamGame[] | undefined,
  minutesOf: (game: SteamGame) => number,
  hours: (minutes: number) => number
) {
  return games
    ?.filter((game) => minutesOf(game) > 0)
    .sort((a, b) => minutesOf(b) - minutesOf(a))
    .slice(0, MAX_DRAWN_ITEMS)
    .map((game) => ({ name: game.name, cover: game.header_image, hours: hours(minutesOf(game)) }))
}

export function steamValues(_config: SteamConfig, data: Partial<SteamData>): DrawingValues {
  const { playerSummary, statistics, games } = data
  return {
    name: playerSummary?.personaname,
    avatar: playerSummary?.avatarfull,
    games_total: statistics?.totalGames,
    hours_total: statistics && !hidesTotalPlaytime(statistics) ? Math.round(statistics.totalPlaytime / 60) : undefined,
    hours_recent: statistics && oneDecimal(statistics.recentPlaytime),
    top: ranked(
      games,
      (game) => game.playtime_forever,
      (minutes) => Math.round(minutes / 60)
    ),
    recent: ranked(games, (game) => game.playtime_2weeks ?? 0, oneDecimal),
  }
}

export const steamItems: ListFields = {
  top: ["name", "cover", "hours"],
  recent: ["name", "cover", "hours"],
}

const STATISTICS = ["name", "avatar", "games_total", "hours_total", "hours_recent"]

const LISTS = [
  { list: "top", section: "top_games", max: "top_games_max" },
  { list: "recent", section: "recent_games", max: "recent_games_max" },
] as const

export function steamFetchConfig<T extends SteamConfig>(config: T, use: DrawingUse): T {
  const next: SteamConfig = { ...config }
  const sections = new Set(config.sections)
  if (STATISTICS.some((name) => use.names.has(name))) sections.add("statistics")

  for (const { list, section, max } of LISTS) {
    if (!use.names.has(list)) continue
    // The sections draw 5 without a limit of their own (RecentGames, TopGames)
    const own = config.sections.includes(section) ? Number(config[max]) || 5 : undefined
    sections.add(section)
    next[max] = itemsToFetch(use.items(list), own)
  }

  return { ...next, sections: [...sections] } as T
}
