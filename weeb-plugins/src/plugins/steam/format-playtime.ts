import type { SteamStatistics } from "./types"

/**
 * Whether the account keeps its total playtime private, an option under Game details in
 * Steam's Privacy Settings: Steam then answers 0 minutes for every game. The card leaves the
 * total out instead of saying nothing was ever played. An account that really never played
 * any of its games gives the same answer, and loses only a "0m".
 */
export function hidesTotalPlaytime(statistics: SteamStatistics): boolean {
  return statistics.totalGames > 0 && statistics.totalPlaytime === 0
}

/**
 * Steam playtime, which the API gives in minutes: "852d 23h", "3h", "51m".
 *
 * Each section had its own copy. The statistics one floored anything under an hour to
 * "0h", so 51 minutes in the last two weeks read as nothing played; the recent games one
 * had no days and showed 20471h for a library played 852 days.
 */
export function formatPlaytime(minutes: number): string {
  const total = Math.max(0, Math.floor(minutes))
  const hours = Math.floor(total / 60)
  const days = Math.floor(hours / 24)
  if (days > 0) return `${days}d ${hours % 24}h`
  if (hours > 0) return `${hours}h`
  return `${total}m`
}

/** Playtime as Steam's own library says it, in hours: "1,240 h", "2.5 h", "45 min". */
export function formatHours(minutes: number): string {
  const total = Math.max(0, Math.floor(minutes))
  if (total < 60) return `${total} min`
  const hours = total / 60
  return `${(hours < 10 ? Math.round(hours * 10) / 10 : Math.round(hours)).toLocaleString("en-US")} h`
}
