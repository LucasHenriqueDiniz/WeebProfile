/**
 * The section options as the fetch, the components and calculateHeight read them. Options
 * arrive at the root of the config; the PluginManager also copies them to `nonEssential`.
 */

import {
  QUEUE_FILTERS,
  type BestSort,
  type ChampionStyle,
  type HistoryStyle,
  type LastMatchStyle,
  type LeagueOfLegendsConfig,
  type QueueFilter,
  type RankedQueueOption,
  type RankedStyle,
} from "./types"

export const SECTION_IDS = [
  "ranked",
  "mastery",
  "best_champions",
  "last_match",
  "match_history",
  "stats",
  "roles",
] as const
export type SectionId = (typeof SECTION_IDS)[number]

export type Style = "default" | "terminal"
export type Size = "half" | "full"

export const DEFAULT_TITLES: Record<SectionId, string> = {
  ranked: "Rank",
  mastery: "Champion Mastery",
  best_champions: "Best Win Rates",
  last_match: "Last Match",
  match_history: "Recent Matches",
  stats: "Averages",
  roles: "Roles",
}

/** The sections that show their picture without a title over it, unless asked. */
const TITLE_HIDDEN: Record<SectionId, boolean> = {
  ranked: true,
  mastery: false,
  best_champions: false,
  last_match: true,
  match_history: false,
  stats: false,
  roles: false,
}

/** Each section's title keys, spelled out so they can be found (validate-config-options looks for them). */
const TITLE_KEYS: Record<SectionId, { title: string; hide: string }> = {
  ranked: { title: "ranked_title", hide: "ranked_hide_title" },
  mastery: { title: "mastery_title", hide: "mastery_hide_title" },
  best_champions: { title: "best_champions_title", hide: "best_champions_hide_title" },
  last_match: { title: "last_match_title", hide: "last_match_hide_title" },
  match_history: { title: "match_history_title", hide: "match_history_hide_title" },
  stats: { title: "stats_title", hide: "stats_hide_title" },
  roles: { title: "roles_title", hide: "roles_hide_title" },
}

export function readOption<T>(config: LeagueOfLegendsConfig, key: string): T | undefined {
  return (config[key] ?? config.nonEssential?.[key]) as T | undefined
}

/** A whole number from `min` to `max`, `fallback` when unset. */
function count(value: unknown, fallback: number, max: number, min = 1): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= min ? Math.min(Math.floor(n), max) : fallback
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

/** How many of the latest matches a section looks at: the select's "10", "20" or "50". */
const sample = (value: unknown): number => Number(oneOf(String(value), ["10", "20", "50"], "20"))

export function resolveOptions(config: LeagueOfLegendsConfig) {
  const read = <T>(key: string) => readOption<T>(config, key)
  const queue = (value: unknown): QueueFilter => oneOf(value, QUEUE_FILTERS, "ranked")
  const style: Style = (config as { style?: string }).style === "terminal" ? "terminal" : "default"
  return {
    style,
    title: (id: SectionId): string => read<string>(TITLE_KEYS[id].title) || DEFAULT_TITLES[id],
    hideTitle: (id: SectionId): boolean => read<boolean>(TITLE_KEYS[id].hide) ?? TITLE_HIDDEN[id],
    ranked: {
      queue: oneOf<RankedQueueOption>(read("ranked_queue"), ["auto", "solo", "flex"], "auto"),
      style: oneOf<RankedStyle>(read("ranked_style"), ["banner", "emblem", "queues"], "banner"),
      champion: String(read("ranked_champion") ?? "").trim(),
      showForm: read<boolean>("ranked_show_form") !== false,
      showLevel: read<boolean>("ranked_show_level") !== false,
    },
    mastery: {
      style: oneOf<ChampionStyle>(read("mastery_style"), ["cards", "podium", "list"], "cards"),
      max: count(read("mastery_max"), 4, 10),
    },
    best: {
      style: oneOf<ChampionStyle>(read("best_champions_style"), ["cards", "podium", "list"], "cards"),
      max: count(read("best_champions_max"), 4, 10),
      sort: oneOf<BestSort>(read("best_champions_sort"), ["winrate", "games", "kda"], "winrate"),
      minGames: count(read("best_champions_min_games"), 2, 20),
      queue: queue(read("best_champions_queue")),
      matches: sample(read("best_champions_matches")),
    },
    lastMatch: {
      style: oneOf<LastMatchStyle>(read("last_match_style"), ["banner", "compact"], "banner"),
      queue: queue(read("last_match_queue")),
    },
    history: {
      style: oneOf<HistoryStyle>(read("match_history_style"), ["list", "icons"], "list"),
      max: count(read("match_history_max"), 5, 20),
      queue: queue(read("match_history_queue")),
    },
    stats: { queue: queue(read("stats_queue")), matches: sample(read("stats_matches")) },
    roles: { queue: queue(read("roles_queue")), matches: sample(read("roles_matches")) },
  }
}

export type ResolvedOptions = ReturnType<typeof resolveOptions>
