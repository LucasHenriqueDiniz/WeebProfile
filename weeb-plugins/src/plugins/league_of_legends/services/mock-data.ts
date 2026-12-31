/**
 * A made-up player for previews and development: "PoroSnacks#BR1", Emerald II. The art and
 * the item icons are Data Dragon's own: a preview keeps their URLs, a dev render embeds
 * them as production does.
 */

import { artKey } from "../art-keys"
import type { ResolvedOptions, SectionId } from "../options"
import {
  QUEUE_FILTERS,
  type LeagueOfLegendsData,
  type LolChampion,
  type LolMatch,
  type QueueFilter,
  type Role,
} from "../types"
import { ddragonImage, findChampion, imageUrl, type ChampionMap } from "./ddragon"
import { wantedImages, wantsProfileIcon } from "./images"
import { inFilter, queueName } from "./matches"

/** Pinned, so the committed previews do not change with each patch. */
export const MOCK_VERSION = "16.24.1"
const PROFILE_ICON = 588

const champion = (id: string, name = id): LolChampion => ({ id, name })
const AHRI = champion("Ahri")
const LUX = champion("Lux")
const JINX = champion("Jinx")
const EKKO = champion("Ekko")
const THRESH = champion("Thresh")
const YASUO = champion("Yasuo")
const EZREAL = champion("Ezreal")
const LEONA = champion("Leona")
const LEE = champion("LeeSin", "Lee Sin")
const GAREN = champion("Garen")

const CHAMPIONS = [AHRI, LUX, JINX, EKKO, THRESH, YASUO, EZREAL, LEONA, LEE, GAREN]
const MOCK_MAP: ChampionMap = Object.fromEntries(CHAMPIONS.map((c, i) => [String(i), c]))

type Row = [
  champion: LolChampion,
  win: 0 | 1,
  kills: number,
  deaths: number,
  assists: number,
  role: Role | null,
  queueId: number,
  minutes: number,
]

/** Newest first. */
const GAMES: Row[] = [
  [JINX, 1, 12, 3, 9, "BOTTOM", 420, 31],
  [AHRI, 1, 8, 2, 11, "MIDDLE", 420, 27],
  [LUX, 0, 3, 7, 14, "UTILITY", 420, 34],
  [AHRI, 1, 15, 4, 6, "MIDDLE", 420, 29],
  [EKKO, 1, 9, 5, 8, "JUNGLE", 440, 33],
  [AHRI, 1, 6, 1, 12, "MIDDLE", 420, 22],
  [YASUO, 0, 5, 9, 4, "MIDDLE", 420, 26],
  [LUX, 1, 4, 3, 21, "UTILITY", 420, 36],
  [JINX, 0, 7, 8, 5, "BOTTOM", 420, 30],
  [AHRI, 1, 11, 2, 9, "MIDDLE", 420, 25],
  [LEONA, 1, 2, 4, 19, "UTILITY", 440, 32],
  [LUX, 1, 9, 6, 17, null, 450, 19],
  [AHRI, 0, 4, 6, 7, "MIDDLE", 420, 28],
  [JINX, 1, 18, 5, 7, "BOTTOM", 400, 35],
  [EKKO, 0, 6, 7, 6, "JUNGLE", 420, 31],
  [EZREAL, 1, 10, 3, 8, "BOTTOM", 420, 24],
  [THRESH, 1, 1, 5, 24, "UTILITY", 440, 29],
  [GAREN, 0, 3, 5, 2, "TOP", 400, 23],
  [LEE, 1, 7, 4, 13, "JUNGLE", 420, 30],
  [JINX, 1, 13, 2, 10, "BOTTOM", 450, 18],
  [AHRI, 1, 9, 3, 15, "MIDDLE", 420, 33],
  [LUX, 0, 2, 8, 9, "MIDDLE", 440, 27],
  [YASUO, 1, 14, 6, 5, "TOP", 420, 38],
  [AHRI, 1, 10, 4, 8, "MIDDLE", 420, 26],
]

const ITEMS = [6655, 3020, 3157, 4645, 3135, 3089, 3363]
const HOUR = 3_600_000

function games(now: number): LolMatch[] {
  return GAMES.map(([picked, win, kills, deaths, assists, role, queueId, mins], i) => ({
    champion: picked,
    win: win === 1,
    kills,
    deaths,
    assists,
    cs: role === "UTILITY" ? 28 + i : 160 + ((i * 17) % 80),
    vision: role === "UTILITY" ? 62 : 18 + (i % 9),
    damage: 14_000 + kills * 1_300 + (i % 5) * 900,
    teamKills: kills + assists + 6 + (i % 5),
    pentakills: i === 13 ? 1 : 0,
    items: ITEMS.slice(0, 7 - (i % 3)),
    role,
    queueId,
    queue: queueName(queueId),
    duration: mins * 60 + ((i * 13) % 60),
    endedAt: now - (i * 19 + 2) * HOUR,
  }))
}

const IN_QUEUE: Record<QueueFilter, (match: LolMatch) => boolean> = {
  ranked: (m) => m.queueId === 420 || m.queueId === 440,
  solo: (m) => m.queueId === 420,
  flex: (m) => m.queueId === 440,
  normal: (m) => m.queueId === 400,
  aram: (m) => m.queueId === 450,
  all: () => true,
}

export function mockBase(now = Date.now()): LeagueOfLegendsData {
  const matches = games(now)
  return {
    riotId: { name: "PoroSnacks", tag: "BR1" },
    platform: "br1",
    level: 312,
    profileIcon: null,
    ranks: [
      { queue: "solo", tier: "EMERALD", division: "II", lp: 63, wins: 128, losses: 104, hotStreak: false },
      { queue: "flex", tier: "PLATINUM", division: "I", lp: 41, wins: 37, losses: 29, hotStreak: true },
    ],
    rankedChampion: AHRI,
    mastery: [
      [AHRI, 28, 412_300],
      [LUX, 21, 287_900],
      [JINX, 14, 164_200],
      [EKKO, 10, 98_400],
      [THRESH, 9, 81_000],
      [YASUO, 8, 66_500],
      [EZREAL, 7, 52_100],
      [LEONA, 6, 44_800],
      [LEE, 5, 31_000],
      [GAREN, 4, 22_600],
    ].map(([picked, level, points]) => ({
      champion: picked as LolChampion,
      level: level as number,
      points: points as number,
    })),
    matches,
    lists: Object.fromEntries(
      QUEUE_FILTERS.map((filter) => [
        filter,
        matches.flatMap((m, i) => (IN_QUEUE[filter](m) && inFilter(m, filter) ? [i] : [])),
      ])
    ),
    images: {},
    emblems: {},
  }
}

export async function mockData(
  options: ResolvedOptions,
  sections: readonly SectionId[],
  { embed }: { embed: boolean }
): Promise<LeagueOfLegendsData> {
  const data = mockBase()
  data.rankedChampion = findChampion(MOCK_MAP, options.ranked.champion) ?? AHRI
  const { EMBLEMS } = await import("./emblems")
  for (const rank of data.ranks) data.emblems[rank.tier] = EMBLEMS[rank.tier]
  await Promise.all(
    wantedImages(data, options, sections).map(async ([kind, id]) => {
      const src = embed ? await ddragonImage(kind, id, MOCK_VERSION) : imageUrl(kind, id, MOCK_VERSION)
      if (src) data.images[artKey(kind, id)] = src
    })
  )
  if (wantsProfileIcon(options, sections)) {
    data.profileIcon = embed
      ? await ddragonImage("profileicon", PROFILE_ICON, MOCK_VERSION)
      : imageUrl("profileicon", PROFILE_ICON, MOCK_VERSION)
  }
  return data
}
