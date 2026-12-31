/**
 * League of Legends plugin types.
 *
 * A player is a Riot ID ("Name#TAG") and a platform (na1, br1, euw1...). Nothing here
 * carries the PUUID or another player's name: the data only holds what the card draws.
 */

import type { BasePluginConfig, NonEssentialPluginConfig } from "../shared/types/base"

/** The platforms of each regional cluster. PH2 and TH2 were merged into SG2 in 2025. */
export const PLATFORM_CLUSTERS = {
  na1: "americas",
  br1: "americas",
  la1: "americas",
  la2: "americas",
  euw1: "europe",
  eun1: "europe",
  tr1: "europe",
  ru: "europe",
  me1: "europe",
  kr: "asia",
  jp1: "asia",
  oc1: "sea",
  sg2: "sea",
  tw2: "sea",
  vn2: "sea",
} as const
export type Platform = keyof typeof PLATFORM_CLUSTERS
export type Cluster = (typeof PLATFORM_CLUSTERS)[Platform]

export const QUEUE_FILTERS = ["ranked", "solo", "flex", "normal", "aram", "all"] as const
export type QueueFilter = (typeof QUEUE_FILTERS)[number]

export const TIERS = [
  "IRON",
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "EMERALD",
  "DIAMOND",
  "MASTER",
  "GRANDMASTER",
  "CHALLENGER",
] as const
export type Tier = (typeof TIERS)[number]

/** In map order, as the roles section lists them. */
export const ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"] as const
export type Role = (typeof ROLES)[number]

export type RankQueue = "solo" | "flex"
export type RankedQueueOption = "auto" | RankQueue
export type RankedStyle = "banner" | "emblem" | "queues"
export type ChampionStyle = "cards" | "podium" | "list"
export type BestSort = "winrate" | "games" | "kda"
export type LastMatchStyle = "banner" | "compact"
export type HistoryStyle = "list" | "icons"

export interface LeagueOfLegendsOptions {
  /** "Name#TAG". */
  riot_id?: string
  /** A platform, or "auto" to ask the account for it. */
  region?: string
  ranked_title?: string
  ranked_hide_title?: boolean
  ranked_queue?: RankedQueueOption
  ranked_style?: RankedStyle
  ranked_champion?: string
  ranked_show_form?: boolean
  ranked_show_level?: boolean
  mastery_title?: string
  mastery_hide_title?: boolean
  mastery_style?: ChampionStyle
  mastery_max?: number
  best_champions_title?: string
  best_champions_hide_title?: boolean
  best_champions_style?: ChampionStyle
  best_champions_max?: number
  best_champions_sort?: BestSort
  best_champions_min_games?: number
  best_champions_queue?: QueueFilter
  best_champions_matches?: string
  last_match_title?: string
  last_match_hide_title?: boolean
  last_match_style?: LastMatchStyle
  last_match_queue?: QueueFilter
  match_history_title?: string
  match_history_hide_title?: boolean
  match_history_style?: HistoryStyle
  match_history_max?: number
  match_history_queue?: QueueFilter
  stats_title?: string
  stats_hide_title?: boolean
  stats_queue?: QueueFilter
  stats_matches?: string
  roles_title?: string
  roles_hide_title?: boolean
  roles_queue?: QueueFilter
  roles_matches?: string
}

export interface LeagueOfLegendsNonEssentialConfig extends NonEssentialPluginConfig, LeagueOfLegendsOptions {}

export interface LeagueOfLegendsConfig extends BasePluginConfig, LeagueOfLegendsOptions {
  nonEssential?: LeagueOfLegendsNonEssentialConfig
  [key: string]: any // Index signature for compatibility with PluginConfig
}

export interface LolChampion {
  /** Data Dragon's id, which names its art ("MonkeyKing"). */
  id: string
  name: string
}

export interface LolRank {
  queue: RankQueue
  tier: Tier
  /** "I" to "IV"; empty from Master up, which has no divisions. */
  division: string
  lp: number
  wins: number
  losses: number
  hotStreak: boolean
}

export interface LolMastery {
  champion: LolChampion
  level: number
  points: number
}

export interface LolMatch {
  champion: LolChampion
  win: boolean
  kills: number
  deaths: number
  assists: number
  /** Lane minions and jungle monsters. */
  cs: number
  vision: number
  /** Damage dealt to champions. */
  damage: number
  /** The kills of the player's whole team, the player's included. */
  teamKills: number
  pentakills: number
  /** Item ids in the inventory's order, empty slots left out. */
  items: number[]
  /** Null where the mode has no lanes (ARAM). */
  role: Role | null
  queueId: number
  queue: string
  /** Seconds. */
  duration: number
  /** Unix ms. */
  endedAt: number
}

export interface LeagueOfLegendsData {
  riotId: { name: string; tag: string }
  platform: Platform
  level: number | null
  /** Data URI (a URL in a preview), or null when no style draws it. */
  profileIcon: string | null
  ranks: LolRank[]
  /** The champion whose art the rank banner shows. */
  rankedChampion: LolChampion | null
  mastery: LolMastery[]
  /** Every match read, newest first. Custom games and remakes never get here. */
  matches: LolMatch[]
  /** Per queue filter, its list newest first: indexes into `matches`, -1 for a match left out. */
  lists: Partial<Record<QueueFilter, number[]>>
  /** Champion art and item icons the card draws, by `artKey` (art-keys.ts). */
  images: Record<string, string>
  emblems: Partial<Record<Tier, string>>
}
