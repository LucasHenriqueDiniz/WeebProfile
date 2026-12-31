/** The pictures a card draws, from what its sections show, and nothing more. */

import { artKey, type ArtKind } from "../art-keys"
import type { ResolvedOptions, SectionId } from "../options"
import type { ChampionStyle, LeagueOfLegendsData } from "../types"
import { bestRows, historyRows, lastMatch, masteryRows } from "../views"

type Wanted = [kind: ArtKind, id: string | number]

export function wantedImages(
  data: LeagueOfLegendsData,
  options: ResolvedOptions,
  sections: readonly SectionId[]
): Wanted[] {
  const terminal = options.style === "terminal"
  const championKind = (style: ChampionStyle): ArtKind => (terminal || style === "list" ? "icon" : "loading")
  const wanted: Wanted[] = []
  for (const section of sections) {
    switch (section) {
      case "ranked":
        if (!terminal && options.ranked.style === "banner" && data.rankedChampion) {
          wanted.push(["centered", data.rankedChampion.id])
        }
        break
      case "mastery":
        for (const row of masteryRows(data, options))
          wanted.push([championKind(options.mastery.style), row.champion.id])
        break
      case "best_champions":
        for (const row of bestRows(data, options)) wanted.push([championKind(options.best.style), row.champion.id])
        break
      case "last_match": {
        const match = lastMatch(data, options)
        if (!match) break
        wanted.push([!terminal && options.lastMatch.style === "banner" ? "centered" : "icon", match.champion.id])
        for (const item of match.items) wanted.push(["item", item])
        break
      }
      case "match_history":
        for (const match of historyRows(data, options)) wanted.push(["icon", match.champion.id])
        break
    }
  }
  return [...new Map(wanted.map((w) => [artKey(...w), w])).values()]
}

/** The profile picture sits beside the Riot ID where the rank has no champion art. */
export const wantsProfileIcon = (options: ResolvedOptions, sections: readonly SectionId[]): boolean =>
  sections.includes("ranked") && options.style !== "terminal" && options.ranked.style !== "banner"
