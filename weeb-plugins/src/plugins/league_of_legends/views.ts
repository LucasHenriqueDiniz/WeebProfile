/**
 * What each section draws, derived from the data and its options. The components,
 * calculateHeight and the image downloads all read these, so they agree.
 */

import type { ResolvedOptions } from "./options"
import {
  ROLES,
  type BestSort,
  type ChampionStyle,
  type LeagueOfLegendsData,
  type LolChampion,
  type LolMatch,
  type LolRank,
  type QueueFilter,
  type RankQueue,
  type Role,
} from "./types"

/** Ids read for `limit` matches: some are spare, for the remakes left out. */
export const idsFor = (limit: number): number => Math.max(5, limit + 3)

/** The latest `limit` matches of a queue's list, from the first `idsFor(limit)` of it. */
export function matchesOf(data: LeagueOfLegendsData, queue: QueueFilter, limit: number): LolMatch[] {
  return (data.lists[queue] ?? [])
    .slice(0, idsFor(limit))
    .map((index) => data.matches[index])
    .filter((match): match is LolMatch => match !== undefined)
    .slice(0, limit)
}

export const rankIn = (ranks: LolRank[], queue: RankQueue): LolRank | null =>
  ranks.find((rank) => rank.queue === queue) ?? null

/** The queue the rank section shows: the one asked for, or solo, or flex when only flex is ranked. */
export function shownQueue(ranks: LolRank[], option: ResolvedOptions["ranked"]["queue"]): RankQueue {
  if (option !== "auto") return option
  return !rankIn(ranks, "solo") && rankIn(ranks, "flex") ? "flex" : "solo"
}

/**
 * The list the "last 10" dots come from: the shown rank's queue, or every ranked game
 * for a player with no rank yet (placements).
 */
export function formQueue(ranks: LolRank[], option: ResolvedOptions["ranked"]["queue"]): QueueFilter {
  const queue = shownQueue(ranks, option)
  return rankIn(ranks, queue) || option !== "auto" ? queue : "ranked"
}

export const FORM_LENGTH = 10

export interface RankedView {
  queue: RankQueue
  rank: LolRank | null
  /** The list the dots and the lane come from. */
  listed: QueueFilter
  /** The latest results, oldest first, so the last dot is the last game. */
  form: boolean[]
  /** The lane played most in those games. */
  role: Role | null
}

function mostPlayed(matches: LolMatch[]): Role | null {
  const counts = new Map<Role, number>()
  for (const match of matches) if (match.role) counts.set(match.role, (counts.get(match.role) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

export function rankedView(data: LeagueOfLegendsData, options: ResolvedOptions): RankedView {
  const queue = shownQueue(data.ranks, options.ranked.queue)
  const listed = formQueue(data.ranks, options.ranked.queue)
  // The two queues side by side have no room for one queue's games.
  const recent =
    options.ranked.showForm && options.ranked.style !== "queues" ? matchesOf(data, listed, FORM_LENGTH) : []
  return {
    queue,
    rank: rankIn(data.ranks, queue),
    listed,
    form: recent.map((match) => match.win).reverse(),
    role: mostPlayed(recent),
  }
}

export interface BestChampion {
  champion: LolChampion
  games: number
  wins: number
  /** 0 to 100, exact: rounded where it is written. */
  winRate: number
  kda: number
}

export const kdaRatio = (kills: number, deaths: number, assists: number): number =>
  (kills + assists) / Math.max(1, deaths)

const ORDER: Record<BestSort, Array<keyof Pick<BestChampion, "winRate" | "games" | "kda">>> = {
  winrate: ["winRate", "games", "kda"],
  games: ["games", "winRate", "kda"],
  kda: ["kda", "games", "winRate"],
}

/**
 * The champions of those matches, best first. Only those with `minGames` or more; when
 * none has that many, the ones played most.
 */
export function bestChampions(matches: LolMatch[], sort: BestSort, minGames: number): BestChampion[] {
  const totals = new Map<
    string,
    { champion: LolChampion; games: number; wins: number; k: number; d: number; a: number }
  >()
  for (const match of matches) {
    const total = totals.get(match.champion.id) ?? { champion: match.champion, games: 0, wins: 0, k: 0, d: 0, a: 0 }
    total.games += 1
    total.wins += match.win ? 1 : 0
    total.k += match.kills
    total.d += match.deaths
    total.a += match.assists
    totals.set(match.champion.id, total)
  }
  const all = [...totals.values()].map(({ champion, games, wins, k, d, a }) => ({
    champion,
    games,
    wins,
    winRate: (100 * wins) / games,
    kda: kdaRatio(k, d, a),
  }))
  const most = Math.max(0, ...all.map((c) => c.games))
  const enough = all.filter((c) => c.games >= minGames)
  return (enough.length > 0 ? enough : all.filter((c) => c.games === most)).sort((a, b) => {
    for (const key of ORDER[sort]) if (a[key] !== b[key]) return b[key] - a[key]
    return a.champion.name.localeCompare(b.champion.name)
  })
}

/** A podium holds three. The terminal has no podium, so there the person's maximum counts. */
export const shownCount = (options: ResolvedOptions, { style, max }: { style: ChampionStyle; max: number }): number =>
  style === "podium" && options.style !== "terminal" ? 3 : max

export const masteryRows = (data: LeagueOfLegendsData, options: ResolvedOptions) =>
  data.mastery.slice(0, shownCount(options, options.mastery))

export function bestRows(data: LeagueOfLegendsData, options: ResolvedOptions): BestChampion[] {
  const { queue, matches, sort, minGames } = options.best
  return bestChampions(matchesOf(data, queue, matches), sort, minGames).slice(0, shownCount(options, options.best))
}

export const lastMatch = (data: LeagueOfLegendsData, options: ResolvedOptions): LolMatch | null =>
  matchesOf(data, options.lastMatch.queue, 1)[0] ?? null

export const historyRows = (data: LeagueOfLegendsData, options: ResolvedOptions): LolMatch[] =>
  matchesOf(data, options.history.queue, options.history.max)

export interface Averages {
  games: number
  winRate: number
  kda: number
  csPerMinute: number
  /** 0 to 100: the share of the team's kills the player had a part in. */
  killParticipation: number
  vision: number
  damagePerMinute: number
  pentakills: number
}

export function averages(matches: LolMatch[]): Averages | null {
  if (matches.length === 0) return null
  const sum = (pick: (match: LolMatch) => number): number => matches.reduce((total, m) => total + pick(m), 0)
  const minutes = Math.max(1, sum((m) => m.duration) / 60)
  const teamKills = sum((m) => m.teamKills)
  return {
    games: matches.length,
    winRate: Math.round((100 * sum((m) => (m.win ? 1 : 0))) / matches.length),
    kda: kdaRatio(
      sum((m) => m.kills),
      sum((m) => m.deaths),
      sum((m) => m.assists)
    ),
    csPerMinute: sum((m) => m.cs) / minutes,
    killParticipation: teamKills > 0 ? Math.round((100 * sum((m) => m.kills + m.assists)) / teamKills) : 0,
    vision: sum((m) => m.vision) / matches.length,
    damagePerMinute: sum((m) => m.damage) / minutes,
    pentakills: sum((m) => m.pentakills),
  }
}

export interface StatTile {
  key: string
  label: string
  value: string
}

export function statTiles(data: LeagueOfLegendsData, options: ResolvedOptions): StatTile[] {
  const stats = averages(matchesOf(data, options.stats.queue, options.stats.matches))
  if (!stats) return []
  return [
    { key: "winrate", label: "Win rate", value: `${stats.winRate}%` },
    { key: "kda", label: "KDA", value: stats.kda.toFixed(2) },
    { key: "cs", label: "CS / min", value: stats.csPerMinute.toFixed(1) },
    { key: "kp", label: "Kill part.", value: `${stats.killParticipation}%` },
    { key: "vision", label: "Vision", value: stats.vision.toFixed(1) },
    { key: "damage", label: "Damage / min", value: Math.round(stats.damagePerMinute).toLocaleString("en-US") },
    ...(stats.pentakills > 0 ? [{ key: "penta", label: "Pentakills", value: String(stats.pentakills) }] : []),
  ]
}

export interface RoleRow {
  role: Role
  games: number
  winRate: number
  /** 0 to 1, of the role played most. */
  share: number
}

/** The lanes played, in map order. Modes without lanes count for none. */
export function roleRows(data: LeagueOfLegendsData, options: ResolvedOptions): RoleRow[] {
  const matches = matchesOf(data, options.roles.queue, options.roles.matches)
  const rows = ROLES.flatMap((role) => {
    const played = matches.filter((m) => m.role === role)
    if (played.length === 0) return []
    const winRate = Math.round((100 * played.filter((m) => m.win).length) / played.length)
    return [{ role, games: played.length, winRate }]
  })
  const most = Math.max(1, ...rows.map((r) => r.games))
  return rows.map((r) => ({ ...r, share: r.games / most }))
}
