/** Each section's body height, or null when it has nothing to draw and is left out. */

import {
  TERMINAL_LINE,
  championsHeight,
  historyHeight,
  lastMatchHeight,
  rankedHeight,
  rolesHeight,
  statsHeight,
} from "./layout"
import type { ResolvedOptions, SectionId, Size } from "./options"
import { lastMatchLines, rankedLines } from "./terminal-lines"
import type { LeagueOfLegendsData } from "./types"
import { bestRows, historyRows, lastMatch, masteryRows, roleRows, statTiles } from "./views"

/** The terminal prints its numbers two to a line in a half card, four in a full one. */
export const TERMINAL_STAT_COLUMNS: Record<Size, number> = { half: 1, full: 2 }

export function sectionBody(
  id: SectionId,
  data: LeagueOfLegendsData,
  options: ResolvedOptions,
  size: Size
): number | null {
  const terminal = options.style === "terminal"
  const lines = (n: number): number => n * TERMINAL_LINE
  const some = (n: number, height: (n: number) => number): number | null =>
    n === 0 ? null : terminal ? lines(n) : height(n)

  switch (id) {
    case "ranked":
      return terminal
        ? lines(rankedLines(data, options).length)
        : rankedHeight(options.ranked.style, size, options.ranked.showForm)
    case "mastery":
      return some(masteryRows(data, options).length, (n) => championsHeight("mastery", options.mastery.style, size, n))
    case "best_champions":
      return some(bestRows(data, options).length, (n) => championsHeight("best", options.best.style, size, n))
    case "last_match": {
      const match = lastMatch(data, options)
      if (!match) return null
      return terminal ? lines(lastMatchLines(match).length) : lastMatchHeight(options.lastMatch.style, size)
    }
    case "match_history":
      return some(historyRows(data, options).length, (n) => historyHeight(options.history.style, size, n))
    case "stats": {
      const n = statTiles(data, options).length
      if (n === 0) return null
      return terminal ? lines(Math.ceil(n / TERMINAL_STAT_COLUMNS[size])) : statsHeight(size, n)
    }
    case "roles":
      return some(roleRows(data, options).length, rolesHeight)
  }
}
