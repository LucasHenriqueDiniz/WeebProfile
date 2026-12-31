/**
 * Reads a League of Legends player from the Riot API with the application's key: only what
 * the enabled sections draw, then the art from Data Dragon.
 */

import type { EssentialPluginConfig } from "../../shared/types/base"
import { artKey } from "../art-keys"
import { SECTION_IDS, resolveOptions, type ResolvedOptions, type SectionId } from "../options"
import { sectionBody } from "../sections"
import {
  PLATFORM_CLUSTERS,
  type LeagueOfLegendsConfig,
  type LeagueOfLegendsData,
  type LolChampion,
  type LolMastery,
  type LolMatch,
  type LolRank,
  type Platform,
  type QueueFilter,
  type Tier,
  TIERS,
} from "../types"
import { FORM_LENGTH, formQueue, idsFor, masteryRows, shownCount } from "../views"
import { championMap, championOf, ddragonImage, findChampion, latestVersion, type ChampionMap } from "./ddragon"
import { wantedImages, wantsProfileIcon } from "./images"
import { inFilter, listQuery, mapMatch, type MatchResponse } from "./matches"
import { mockData } from "./mock-data"
import { PLATFORM_NAMES, toPlatform } from "./platforms"
import { parseRiotId } from "./riot-id"
import { RiotNotFoundError, createRiotClient, inBatches, type RiotClient } from "./riot"

/** Match details and images read at a time. */
const AT_A_TIME = 8
/** One deadline for the card's data and pictures: the dashboard gives up at 60 s. */
const CARD_TIMEOUT_MS = 50_000

interface AccountResponse {
  puuid: string
  gameName?: string
  tagLine?: string
}

interface SummonerResponse {
  summonerLevel?: number
  profileIconId?: number
}

interface LeagueEntry {
  queueType?: string
  tier?: string
  rank?: string
  leaguePoints?: number
  wins?: number
  losses?: number
  hotStreak?: boolean
}

interface MasteryResponse {
  championId: number
  championLevel?: number
  championPoints?: number
}

const APEX: ReadonlySet<string> = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"])

export function mapRanks(entries: LeagueEntry[]): LolRank[] {
  const queues: Record<string, LolRank["queue"]> = { RANKED_SOLO_5x5: "solo", RANKED_FLEX_SR: "flex" }
  return entries.flatMap((entry) => {
    const queue = queues[entry.queueType ?? ""]
    if (!queue || !TIERS.includes(entry.tier as Tier)) return []
    return [
      {
        queue,
        tier: entry.tier as Tier,
        division: APEX.has(entry.tier!) ? "" : (entry.rank ?? ""),
        lp: entry.leaguePoints ?? 0,
        wins: entry.wins ?? 0,
        losses: entry.losses ?? 0,
        hotStreak: entry.hotStreak === true,
      },
    ]
  })
}

/** A part a player may not have: a 404 gives the fallback, anything else fails the card. */
async function orElse<T>(request: Promise<T>, fallback: T): Promise<T> {
  try {
    return await request
  } catch (error) {
    if (error instanceof RiotNotFoundError) return fallback
    throw error
  }
}

async function findAccount(riot: RiotClient, cluster: string, id: { name: string; tag: string }) {
  try {
    return await riot.get<AccountResponse>(
      cluster,
      `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(id.name)}/${encodeURIComponent(id.tag)}`,
      "account"
    )
  } catch (error) {
    if (error instanceof RiotNotFoundError) {
      throw new Error(`League of Legends: Riot ID "${id.name}#${id.tag}" was not found.`)
    }
    throw error
  }
}

/** The matches each enabled section looks at, and how many of them, per queue filter. */
export function wantedLists(
  sections: readonly SectionId[],
  options: ResolvedOptions,
  ranks: LolRank[]
): Map<QueueFilter, number> {
  const lists = new Map<QueueFilter, number>()
  const want = (queue: QueueFilter, count: number) => lists.set(queue, Math.max(idsFor(count), lists.get(queue) ?? 0))
  for (const section of sections) {
    if (section === "ranked" && options.ranked.showForm && options.ranked.style !== "queues") {
      want(formQueue(ranks, options.ranked.queue), FORM_LENGTH)
    }
    if (section === "best_champions") want(options.best.queue, options.best.matches)
    if (section === "last_match") want(options.lastMatch.queue, 1)
    if (section === "match_history") want(options.history.queue, options.history.max)
    if (section === "stats") want(options.stats.queue, options.stats.matches)
    if (section === "roles") want(options.roles.queue, options.roles.matches)
  }
  return lists
}

async function readMatches(
  riot: RiotClient,
  cluster: string,
  puuid: string,
  wanted: Map<QueueFilter, number>,
  champions: ChampionMap
): Promise<Pick<LeagueOfLegendsData, "matches" | "lists">> {
  const lists = await Promise.all(
    [...wanted].map(async ([filter, count]) => {
      const path = `/lol/match/v5/matches/by-puuid/${encodeURIComponent(puuid)}/ids?count=${count}${listQuery[filter]}`
      return { filter, ids: await orElse(riot.get<string[]>(cluster, path, "match list"), []) }
    })
  )
  const ids = [...new Set(lists.flatMap((list) => list.ids))]
  // Each response is some 100 KB with ten players: only the player's fields are kept.
  const read = await inBatches(ids, AT_A_TIME, async (id) => {
    const path = `/lol/match/v5/matches/${encodeURIComponent(id)}`
    const response = await orElse<MatchResponse>(riot.get<MatchResponse>(cluster, path, "match"), {})
    return { id, match: mapMatch(response, puuid, champions) }
  })
  const kept = read
    .filter((entry): entry is { id: string; match: LolMatch } => entry.match !== null)
    .sort((a, b) => b.match.endedAt - a.match.endedAt)
  const index = new Map(kept.map((entry, i) => [entry.id, i]))
  return {
    matches: kept.map((entry) => entry.match),
    lists: Object.fromEntries(
      // A match left out keeps its place as -1: a section reads the same ids of the list
      // however long another section made it.
      lists.map(({ filter, ids: listed }) => [
        filter,
        listed.map((id) => {
          const i = index.get(id)
          return i !== undefined && inFilter(kept[i]!.match, filter) ? i : -1
        }),
      ])
    ),
  }
}

export async function fetchLeagueOfLegendsData(
  config: LeagueOfLegendsConfig,
  dev = false,
  essentialConfig?: EssentialPluginConfig,
  previewMode = false
): Promise<LeagueOfLegendsData> {
  const options = resolveOptions(config)
  const sections = (config.sections ?? []).filter((id): id is SectionId =>
    (SECTION_IDS as readonly string[]).includes(id)
  )
  if (dev || previewMode) return mockData(options, sections, { embed: !previewMode })
  const deadline = Date.now() + CARD_TIMEOUT_MS

  const riotId = parseRiotId(config.riot_id ?? config.nonEssential?.riot_id)
  const chosen = toPlatform(config.region ?? config.nonEssential?.region)

  // The generator fills this from its own key (RIOT_API_KEY): it identifies the
  // application, not the user. The renderer turns the row's "apikey" into `apiKey`.
  const apiKey = essentialConfig?.apiKey
  if (!apiKey) throw new Error("League of Legends is unavailable: the server has no Riot API key configured.")
  const riot = createRiotClient(apiKey)

  // account-v1 does not answer in "sea": Asia serves those players' accounts.
  const near = chosen ? PLATFORM_CLUSTERS[chosen] : "americas"
  const accountCluster = near === "sea" ? "asia" : near
  const account = await findAccount(riot, accountCluster, riotId)
  const who = `${account.gameName ?? riotId.name}#${account.tagLine ?? riotId.tag}`
  const puuid = encodeURIComponent(account.puuid)

  let platform: Platform
  if (chosen) platform = chosen
  else {
    const answer = await orElse<{ region?: string }>(
      riot.get(accountCluster, `/riot/account/v1/region/by-game/lol/by-puuid/${puuid}`, "region"),
      {}
    )
    const found = toPlatform(answer.region)
    if (!found) throw new Error(`League of Legends: ${who} has no League of Legends account.`)
    platform = found
  }

  const has = (id: SectionId) => sections.includes(id)
  const [summoner, entries, version] = await Promise.all([
    has("ranked")
      ? riot
          .get<SummonerResponse>(platform, `/lol/summoner/v4/summoners/by-puuid/${puuid}`, "summoner")
          .catch((error: unknown) => {
            if (!(error instanceof RiotNotFoundError)) throw error
            throw new Error(
              `League of Legends: ${who} has no League of Legends account in ${PLATFORM_NAMES[platform]}.`
            )
          })
      : null,
    has("ranked")
      ? riot.get<LeagueEntry[]>(platform, `/lol/league/v4/entries/by-puuid/${puuid}`, "rank")
      : ([] as LeagueEntry[]),
    latestVersion(deadline),
  ])
  const champions = await championMap(version, deadline)
  const ranks = mapRanks(entries)

  // The banner's art: the champion typed, or the one with the most mastery.
  const banner = has("ranked") && options.style === "default" && options.ranked.style === "banner"
  const typed: LolChampion | null = banner ? findChampion(champions, options.ranked.champion) : null
  const masteryCount = Math.max(has("mastery") ? shownCount(options, options.mastery) : 0, banner && !typed ? 1 : 0)
  const [masteryList, matches] = await Promise.all([
    masteryCount > 0
      ? orElse(
          riot.get<MasteryResponse[]>(
            platform,
            `/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=${masteryCount}`,
            "champion mastery"
          ),
          []
        )
      : ([] as MasteryResponse[]),
    readMatches(riot, PLATFORM_CLUSTERS[platform], account.puuid, wantedLists(sections, options, ranks), champions),
  ])
  const mastery: LolMastery[] = masteryList.map((entry) => ({
    champion: championOf(champions, entry.championId),
    level: entry.championLevel ?? 0,
    points: entry.championPoints ?? 0,
  }))

  const data: LeagueOfLegendsData = {
    riotId: { name: account.gameName ?? riotId.name, tag: account.tagLine ?? riotId.tag },
    platform,
    level: summoner?.summonerLevel ?? null,
    profileIcon: null,
    ranks,
    rankedChampion: banner ? (typed ?? mastery[0]?.champion ?? null) : null,
    mastery,
    ...matches,
    images: {},
    emblems: {},
  }

  // Better no card than an empty one over the card the user already has.
  if (sections.length > 0 && sections.every((id) => sectionBody(id, data, options, "half") === null)) {
    throw new Error(
      `League of Legends: nothing to show for ${who}: no games in the chosen queues` +
        (masteryRows(data, options).length === 0 && has("mastery") ? " and no champion mastery." : ".")
    )
  }

  const profileIcon = wantsProfileIcon(options, sections) ? summoner?.profileIconId : undefined
  const [, icon] = await Promise.all([
    inBatches(wantedImages(data, options, sections), AT_A_TIME, async ([kind, id]) => {
      const src = await ddragonImage(kind, id, version, deadline)
      if (src) data.images[artKey(kind, id)] = src
    }),
    profileIcon === undefined ? null : ddragonImage("profileicon", profileIcon, version, deadline),
  ])
  data.profileIcon = icon
  if (has("ranked") && options.style === "default") {
    // Some 140 KB of data URIs, kept out of the dashboard's main bundle.
    const { EMBLEMS } = await import("./emblems")
    for (const rank of ranks) data.emblems[rank.tier] = EMBLEMS[rank.tier]
  }
  return data
}
