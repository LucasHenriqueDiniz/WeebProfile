import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"
import { PluginManager } from "../../manager"
import type { SteamData } from "../types"

// The statistics section had its labels typed in Portuguese ("Horas totais", "Últimas 2
// semanas", "Destaque recente") next to English titles, and floored 51 minutes to "0h".
const plugin = PluginManager.getInstance().get("steam")!
let mock: SteamData

beforeAll(async () => {
  mock = (await plugin.fetchData({ ...plugin.config, sections: ["statistics"] }, true, undefined, true)) as never
})

function render(data: SteamData, style = "default", section = "statistics"): string {
  const config = { ...plugin.config, enabled: true, sections: [section], style, size: "half" }
  return renderToStaticMarkup(<>{plugin.render(config as never, data as never)}</>)
}

describe("steam statistics", () => {
  it("draws its labels in English", () => {
    const html = render(mock)
    for (const portuguese of ["jogos", "Horas", "Últimas", "semanas", "Jogos", "Destaque", "Tempo total"]) {
      expect(html).not.toContain(portuguese)
    }
    expect(html).toContain(">played<")
    expect(html).toContain(">last 2 weeks<")
  })

  it("shows the minutes of a fortnight under an hour", () => {
    const html = render({ ...mock, statistics: { ...mock.statistics, recentPlaytime: 51 } })
    expect(html).toContain(">51 min<")
    expect(html).not.toContain(">0 h<")
  })
})

describe("steam statistics of an account that keeps its total playtime private", () => {
  const withoutTotals = (): SteamData => ({
    ...mock,
    games: mock.games.map((game) => ({ ...game, playtime_forever: 0 })),
    statistics: { ...mock.statistics, totalPlaytime: 0, favoriteGame: null, topGames: [] },
  })

  it.each(["default", "terminal"])("leaves the total out instead of saying 0m (%s)", (style) => {
    const html = render(withoutTotals(), style)
    expect(html).not.toMatch(/Total playtime|>played<|>0 ?m/i)
    expect(html).toContain(style === "default" ? `>${mock.statistics.totalGames}<` : "Total Games")
  })

  it("draws a dash for the total of a recent game in the terminal", () => {
    const html = render(withoutTotals(), "terminal", "recent_games")
    expect(html).not.toContain(">0m<")
    expect(html).toContain(">-<")
  })

  it("keeps the total of an account with no games, where 0 is the truth", () => {
    const statistics = { ...mock.statistics, totalGames: 0, totalPlaytime: 0, recentPlaytime: 0 }
    const html = render({ ...mock, games: [], statistics })
    expect(html).toContain(">played<")
    expect(html.match(/>0 min</g)).toHaveLength(2)
  })
})
