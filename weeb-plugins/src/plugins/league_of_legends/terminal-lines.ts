/** The lines the terminal style prints for the sections that are not rows of champions. */

import type { ResolvedOptions } from "./options"
import { PLATFORM_NAMES } from "./services/platforms"
import type { LeagueOfLegendsData, LolMatch, LolRank, RankQueue } from "./types"
import { rankIn, rankedView, type RankedView } from "./views"

export interface TerminalLine {
  label: string
  value: string
  /** The line's bar, 0 to 1. */
  bar?: number
  /** The latest results, oldest first, drawn instead of the value. */
  form?: boolean[]
  /** Item ids, drawn as icons instead of the value. */
  items?: number[]
  tone?: "win" | "loss"
}

export const QUEUE_LABEL: Record<RankQueue, string> = { solo: "Solo/Duo", flex: "Flex" }

export const ROLE_LABEL = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "Bot", UTILITY: "Support" } as const

/** The queue the rank section names: "Ranked" when its dots are of every ranked game. */
export const queueName = (view: RankedView): string => (view.listed === "ranked" ? "Ranked" : QUEUE_LABEL[view.queue])

const TITLE_CASE = (tier: string) => tier[0] + tier.slice(1).toLowerCase()

export const tierName = (rank: LolRank | null): string =>
  rank ? [TITLE_CASE(rank.tier), rank.division].filter(Boolean).join(" ") : "Unranked"

export const lpText = (lp: number): string => `${lp.toLocaleString("en-US")} LP`

/** Master and above have no divisions and no 100 LP to fill. */
export const hasLpBar = (rank: LolRank): boolean => rank.division !== ""

export const winRateOf = (rank: LolRank): number => Math.round((100 * rank.wins) / Math.max(1, rank.wins + rank.losses))

export const recordText = (rank: LolRank): string => `${rank.wins}W ${rank.losses}L (${winRateOf(rank)}%)`

export function rankedLines(data: LeagueOfLegendsData, options: ResolvedOptions): TerminalLine[] {
  const view = rankedView(data, options)
  const who: TerminalLine[] = [
    { label: "Player", value: `${data.riotId.name}#${data.riotId.tag}` },
    { label: "Server", value: PLATFORM_NAMES[data.platform] },
    ...(options.ranked.showLevel && data.level !== null ? [{ label: "Level", value: String(data.level) }] : []),
  ]
  if (options.ranked.style === "queues") {
    return [
      ...who,
      ...(["solo", "flex"] as const).map((queue) => {
        const rank = rankIn(data.ranks, queue)
        return {
          label: QUEUE_LABEL[queue],
          value: rank ? `${tierName(rank)}, ${lpText(rank.lp)}, ${recordText(rank)}` : "Unranked",
        }
      }),
    ]
  }
  const { rank } = view
  return [
    ...who,
    { label: "Queue", value: queueName(view) },
    { label: "Rank", value: tierName(rank) },
    ...(rank
      ? [
          { label: "LP", value: String(rank.lp), ...(hasLpBar(rank) ? { bar: Math.min(1, rank.lp / 100) } : {}) },
          { label: "Record", value: recordText(rank) },
        ]
      : []),
    ...(view.form.length > 0 ? [{ label: "Form", value: "", form: view.form }] : []),
    ...(view.role ? [{ label: "Role", value: ROLE_LABEL[view.role] }] : []),
  ]
}

export const minutes = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`

export function lastMatchLines(match: LolMatch): TerminalLine[] {
  return [
    {
      label: "Result",
      value: `${match.win ? "Victory" : "Defeat"} (${minutes(match.duration)})`,
      tone: match.win ? "win" : "loss",
    },
    { label: "Champion", value: match.champion.name },
    { label: "KDA", value: `${match.kills}/${match.deaths}/${match.assists}` },
    { label: "CS", value: String(match.cs) },
    { label: "Queue", value: match.queue },
    ...(match.items.length > 0 ? [{ label: "Items", value: "", items: match.items }] : []),
  ]
}
