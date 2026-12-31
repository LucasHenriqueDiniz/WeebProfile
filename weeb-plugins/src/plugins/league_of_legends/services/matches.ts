/** From a match-v5 response to the few fields the card draws. */

import type { QueueFilter } from "../types"
import { ROLES, type LolMatch, type Role } from "../types"
import { championOf, type ChampionMap } from "./ddragon"

export interface MatchParticipant {
  puuid?: string
  championId?: number
  championName?: string
  win?: boolean
  kills?: number
  deaths?: number
  assists?: number
  item0?: number
  item1?: number
  item2?: number
  item3?: number
  item4?: number
  item5?: number
  item6?: number
  totalMinionsKilled?: number
  neutralMinionsKilled?: number
  visionScore?: number
  totalDamageDealtToChampions?: number
  teamPosition?: string
  teamId?: number
  playerSubteamId?: number
  pentaKills?: number
  gameEndedInEarlySurrender?: boolean
}

export interface MatchResponse {
  info?: {
    gameDuration?: number
    gameStartTimestamp?: number
    gameEndTimestamp?: number
    queueId?: number
    gameType?: string
    gameMode?: string
    participants?: MatchParticipant[]
  }
}

const QUEUE_NAMES: Record<number, string> = {
  400: "Normal Draft",
  420: "Ranked Solo",
  430: "Normal Blind",
  440: "Ranked Flex",
  450: "ARAM",
  480: "Swiftplay",
  490: "Quickplay",
  700: "Clash",
  720: "ARAM Clash",
  830: "Co-op vs AI",
  840: "Co-op vs AI",
  850: "Co-op vs AI",
  870: "Co-op vs AI",
  880: "Co-op vs AI",
  890: "Co-op vs AI",
  900: "ARURF",
  1020: "One for All",
  1300: "Nexus Blitz",
  1400: "Ultimate Spellbook",
  1700: "Arena",
  1710: "Arena",
  1900: "URF",
  2400: "ARAM: Mayhem",
}

export function queueName(queueId: number, gameMode = ""): string {
  if (QUEUE_NAMES[queueId]) return QUEUE_NAMES[queueId]!
  if (gameMode === "CLASSIC") return "Summoner's Rift"
  const words = gameMode.toLowerCase().split("_").filter(Boolean)
  return words.map((word) => word[0]!.toUpperCase() + word.slice(1)).join(" ") || "Special game"
}

/** ARAM queues: match-v5's `type=normal` may list them too, and "normal" means the Rift here. */
const ARAM_QUEUES = new Set([100, 450, 720, 2400])

export const inFilter = (match: LolMatch, filter: QueueFilter): boolean =>
  filter !== "normal" || !ARAM_QUEUES.has(match.queueId)

/** The query of the match list for a filter. */
export const listQuery: Record<QueueFilter, string> = {
  ranked: "&type=ranked",
  solo: "&queue=420",
  flex: "&queue=440",
  normal: "&type=normal",
  aram: "&queue=450",
  all: "",
}

const number = (value: number | undefined): number => (Number.isFinite(value) ? value! : 0)

/**
 * The player's side of a match, or null for one the card never shows: a custom game (Riot's
 * rule), a remake, or a response without the player in it. Nothing about the other players
 * leaves this function but the team's kill count.
 */
export function mapMatch(response: MatchResponse, puuid: string, champions: ChampionMap): LolMatch | null {
  const info = response.info
  if (!info || info.gameType === "CUSTOM_GAME" || !info.queueId) return null
  const participants = info.participants ?? []
  const me = participants.find((p) => p.puuid === puuid)
  if (!me || me.gameEndedInEarlySurrender) return null

  // Seconds when the response has an end timestamp; before patch 11.20, milliseconds.
  const duration = Math.round(info.gameEndTimestamp ? number(info.gameDuration) : number(info.gameDuration) / 1000)
  // Arena has teams of two inside two sides.
  const team = participants.filter((p) =>
    me.playerSubteamId ? p.playerSubteamId === me.playerSubteamId : p.teamId === me.teamId
  )
  return {
    champion: championOf(champions, number(me.championId), me.championName),
    win: me.win === true,
    kills: number(me.kills),
    deaths: number(me.deaths),
    assists: number(me.assists),
    cs: number(me.totalMinionsKilled) + number(me.neutralMinionsKilled),
    vision: number(me.visionScore),
    damage: number(me.totalDamageDealtToChampions),
    teamKills: team.reduce((total, p) => total + number(p.kills), 0),
    pentakills: number(me.pentaKills),
    items: [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5, me.item6]
      .map(number)
      .filter((item) => item > 0),
    role: ROLES.includes(me.teamPosition as Role) ? (me.teamPosition as Role) : null,
    queueId: info.queueId,
    queue: queueName(info.queueId, info.gameMode),
    duration,
    endedAt: info.gameEndTimestamp ?? number(info.gameStartTimestamp) + duration * 1000,
  }
}
