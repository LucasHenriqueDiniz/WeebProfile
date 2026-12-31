import { describe, expect, it } from "vitest"
import { resolveOptions } from "./options"
import type { LolMatch, LolRank } from "./types"
import { mockBase } from "./services/mock-data"
import { averages, bestChampions, bestRows, formQueue, masteryRows, shownQueue } from "./views"

const game = (champion: string, win: boolean, over: Partial<LolMatch> = {}): LolMatch => ({
  champion: { id: champion, name: champion },
  win,
  kills: 4,
  deaths: 4,
  assists: 4,
  cs: 180,
  vision: 20,
  damage: 30000,
  teamKills: 20,
  pentakills: 0,
  items: [],
  role: "MIDDLE",
  queueId: 420,
  queue: "Ranked Solo",
  duration: 1800,
  endedAt: 0,
  ...over,
})

/** Lux: 1 of 1. Ahri: 3 of 4, KDA 2. Jinx: 2 of 2, KDA 9. */
const GAMES = [
  game("Ahri", true),
  game("Ahri", true),
  game("Ahri", true),
  game("Ahri", false),
  game("Jinx", true, { kills: 30, assists: 6 }),
  game("Jinx", true, { kills: 30, assists: 6 }),
  game("Lux", true),
]

const names = (list: ReturnType<typeof bestChampions>) => list.map((c) => c.champion.name)

describe("bestChampions", () => {
  it.each([
    ["winrate", ["Jinx", "Ahri"]],
    ["games", ["Ahri", "Jinx"]],
    ["kda", ["Jinx", "Ahri"]],
  ] as const)("sorts by %s", (sort, expected) => {
    expect(names(bestChampions(GAMES, sort, 2))).toEqual(expected)
  })

  it("leaves out the champions under the fewest games", () => {
    expect(names(bestChampions(GAMES, "winrate", 3))).toEqual(["Ahri"])
    expect(bestChampions(GAMES, "winrate", 1)).toHaveLength(3)
  })

  it("falls back to the most played when none has that many games", () => {
    expect(bestChampions(GAMES, "winrate", 20)).toEqual([
      { champion: { id: "Ahri", name: "Ahri" }, games: 4, wins: 3, winRate: 75, kda: 2 },
    ])
  })
})

describe("ranked queue", () => {
  const rank = (queue: LolRank["queue"]) => ({ queue }) as LolRank

  it("shows solo, or flex when only flex is ranked, or the one asked for", () => {
    expect(shownQueue([rank("solo"), rank("flex")], "auto")).toBe("solo")
    expect(shownQueue([rank("flex")], "auto")).toBe("flex")
    expect(shownQueue([], "auto")).toBe("solo")
    expect(shownQueue([rank("flex")], "solo")).toBe("solo")
  })

  it("takes the dots from every ranked game for a player with no rank yet", () => {
    expect(formQueue([], "auto")).toBe("ranked")
    expect(formQueue([rank("flex")], "auto")).toBe("flex")
    expect(formQueue([], "flex")).toBe("flex")
  })
})

describe("averages", () => {
  it("adds up before dividing", () => {
    expect(averages([game("Ahri", true), game("Ahri", false, { deaths: 0, duration: 600, cs: 20 })])).toMatchObject({
      games: 2,
      winRate: 50,
      kda: 4,
      csPerMinute: 5,
      killParticipation: 40,
    })
    expect(averages([])).toBeNull()
  })
})

describe("resolveOptions", () => {
  it("keeps numbers and choices inside what is offered", () => {
    const options = resolveOptions({
      mastery_max: 99,
      match_history_max: 0,
      stats_matches: "1000",
      roles_queue: "urf",
      best_champions_min_games: "3",
    } as never)
    expect(options.mastery.max).toBe(10)
    expect(options.history.max).toBe(5)
    expect(options.stats.matches).toBe(20)
    expect(options.roles.queue).toBe("ranked")
    expect(options.best.minGames).toBe(3)
  })
})

describe("order by win rate", () => {
  it("follows the exact rate, not the rounded one", () => {
    // 4 of 7 is 57.1% and 17 of 30 is 56.7%: both read "57%".
    const games = (champion: string, wins: number, total: number) =>
      Array.from({ length: total }, (_, i) => game(champion, i < wins))
    const list = bestChampions([...games("Jinx", 17, 30), ...games("Ahri", 4, 7)], "winrate", 2)
    expect(names(list)).toEqual(["Ahri", "Jinx"])
    expect(list.map((c) => Math.round(c.winRate))).toEqual([57, 57])
  })
})

describe("podium", () => {
  const data = mockBase()
  const rows = (style: string) => {
    const options = resolveOptions({
      style,
      mastery_style: "podium",
      mastery_max: 6,
      best_champions_style: "podium",
      best_champions_max: 6,
      best_champions_min_games: 1,
    } as never)
    return [masteryRows(data, options).length, bestRows(data, options).length]
  }

  it("shows three in the default style", () => {
    expect(rows("default")).toEqual([3, 3])
  })

  it("does not exist in the terminal: the person's maximum counts there", () => {
    expect(rows("terminal")).toEqual([6, 6])
  })
})
