import { describe, expect, it } from "vitest"
import { drawCustom, drawingUse } from "../shared/custom"
import { chosenDrawing } from "../shared/custom/source"
import { withoutNetwork } from "../shared/custom/test-helpers"
import { steamCustom } from "./custom"
import { steamPluginMetadata } from "./plugin.metadata"
import { getMockSteamData } from "./services/mock-data"
import type { SteamConfig, SteamData, SteamGame } from "./types"

withoutNetwork()

const config = (extra: Record<string, unknown> = {}): SteamConfig => ({
  enabled: true,
  sections: ["custom"],
  ...extra,
})

const values = (data: Partial<SteamData>, extra: Record<string, unknown> = {}) =>
  steamCustom.values(config(extra), data as SteamData)

const fetched = (svg: string, extra: Record<string, unknown> = {}) =>
  steamCustom.fetchConfig(config({ sections: [], ...extra }), drawingUse(svg, {}, steamCustom.items))

const game = (appid: number, forever: number, recent = 0): SteamGame => ({
  appid,
  name: `game ${appid}`,
  playtime_forever: forever,
  playtime_2weeks: recent,
  header_image: `cover ${appid}`,
})

describe("Steam drawing values", () => {
  it("has every variable with the mock data", async () => {
    const mock = await getMockSteamData()
    const all = values(mock)
    expect(all).toMatchObject({
      name: mock.playerSummary!.personaname,
      avatar: mock.playerSummary!.avatarfull,
      games_total: mock.statistics.totalGames,
      hours_total: Math.round(mock.statistics.totalPlaytime / 60),
      hours_recent: Math.round(mock.statistics.recentPlaytime / 6) / 10,
    })
    expect((all.top as unknown[]).length).toBeGreaterThan(0)
    expect((all.recent as unknown[]).length).toBeGreaterThan(0)
  })

  it("ranks the games with time, most played first, 10 at most", () => {
    const games = [game(1, 90, 0), game(2, 600, 9), game(3, 0, 0), game(4, 200, 100)]
    const all = values({ games })
    expect(all.top).toEqual([
      { name: "game 2", cover: "cover 2", hours: 10 },
      { name: "game 4", cover: "cover 4", hours: 3 },
      { name: "game 1", cover: "cover 1", hours: 2 },
    ])
    expect(all.recent).toEqual([
      { name: "game 4", cover: "cover 4", hours: 1.7 },
      { name: "game 2", cover: "cover 2", hours: 0.2 },
    ])
    expect(values({ games: Array.from({ length: 30 }, (_, i) => game(i, i + 1, 1)) }).top).toHaveLength(10)
    // The card's sections sort too: the data itself is left in its order
    expect(games.map((each) => each.appid)).toEqual([1, 2, 3, 4])
  })

  it("has no total when the account keeps it private", () => {
    const statistics = { totalGames: 3, totalPlaytime: 0, recentPlaytime: 90, favoriteGame: null, topGames: [] }
    expect(values({ statistics }).hours_total).toBeUndefined()
    expect(values({ statistics }).hours_recent).toBe(1.5)
  })

  it.each([{}, { playerSummary: null }])("takes partial data (%j)", (data) => {
    for (const value of Object.values(values(data as never))) expect(value).toBeUndefined()
  })

  it("never holds a secret", async () => {
    const all = values(await getMockSteamData(), {
      pat: "SECRET1",
      apiKey: "SECRET2",
      steamId: "SECRET3",
      essential: { steamId: "SECRET4" },
      nonEssential: { token: "SECRET5" },
    })
    expect(JSON.stringify(all)).not.toContain("SECRET")
  })
})

describe("Steam drawing lists", () => {
  it("have the fields they are said to have", async () => {
    const lists = Object.entries(values(await getMockSteamData())).filter(([, value]) => Array.isArray(value))
    expect(Object.fromEntries(lists.map(([name, items]) => [name, Object.keys((items as object[])[0]!)]))).toEqual(
      steamCustom.items
    )
  })
})

describe("Steam drawing designs", () => {
  it("are the ones the metadata offers", () => {
    const section = steamPluginMetadata.sections.find((each) => each.id === "custom")!
    const option = section.configOptions![0] as { defaultValue: string; options: { value: string }[] }
    const ids = steamCustom.designs.map((each) => each.id)
    expect(option.options.map((each) => each.value)).toEqual([...ids, "own"])
    expect(option.defaultValue).toBe(ids[0])
  })

  it.each(steamCustom.designs.flatMap((design) => [[design.id, "half"] as const, [design.id, "full"] as const]))(
    "%s draws every variable it writes (%s)",
    async (custom_design, size) => {
      const { text, fields } = chosenDrawing({ custom_design }, steamCustom.designs, size)
      const drawing = drawCustom({
        text,
        fields,
        values: values(await getMockSteamData()),
        scope: "c_steam",
        width: size === "full" ? 830 : 415,
      })
      expect(drawing.missing).toEqual([])
    }
  )
})

describe("Steam drawing fetch", () => {
  it.each([
    ["{{avatar}}", ["statistics"]],
    ["{{hours_total}}", ["statistics"]],
    ["{{#top}}{{/top}}", ["top_games"]],
    ["{{#recent}}{{/recent}}", ["recent_games"]],
    ["{{#top}}{{name}}{{/top}}", ["top_games"]],
    ["{{$title = hi}}", []],
  ])("asks for what %s reads", (svg, sections) => {
    expect(fetched(svg).sections).toEqual(sections)
  })

  it("asks for as many games as it draws, at most 10", () => {
    expect(fetched("{{#top 3}}{{/top}}").top_games_max).toBe(3)
    expect(fetched("{{#recent}}{{/recent}}").recent_games_max).toBe(10)
    expect(fetched("{{#top 3}}{{/top}}", { top_games_max: 20 }).top_games_max).toBe(3)
  })

  it("keeps the card's limit when the card shows the section and it is larger", () => {
    const svg = "{{#top 3}}{{/top}}"
    expect(fetched(svg, { sections: ["top_games"], top_games_max: 20 }).top_games_max).toBe(20)
    expect(fetched(svg, { sections: ["top_games"], top_games_max: 1 }).top_games_max).toBe(3)
    expect(fetched(svg, { sections: ["top_games"] }).top_games_max).toBe(5)
  })
})
