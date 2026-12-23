import { beforeAll, describe, expect, it } from "vitest"
import { PluginManager } from "../manager"
import { type MeasuredCase, wrongHeights } from "../shared/measured-heights"
import type { SteamData } from "./types"

/**
 * Height of every Steam section against what the browsers draw.
 *
 * Until 11/2026 the compact grid of covers was counted as the list of cards (up to 202px of
 * blank space), a hidden title kept its 10/12px gap, the statistics counted the 40/48px
 * avatar beside a 42/50px name block and 102px stat cards that draw 96/100, and the terminal
 * counted its body's 8px padding once per section (16px of blank space with all three).
 *
 * `MEASURED` is what Chrome 158, Firefox 150 and WebKit 26.4 (Playwright 1.60) drew on
 * 18/11/2026, measured by `pnpm --filter @weeb/svg-generator audit:heights -- --variants
 * --engine=all` (renderPlugins, theme CSS, no terminal header): each section alone and all
 * of them in one card, with every option that changes the height, and the mock changed as
 * `VARIANTS` says.
 *
 * Measured again on 23/12/2026, after the default style was redrawn, in Chrome 159 and the same Firefox and WebKit.
 */

const many = (m: SteamData, n: number): SteamData => ({
  ...m,
  games: Array.from({ length: n }, (_, i) => ({
    ...m.games[i % m.games.length]!,
    appid: 1000 + i,
    name: `Game ${i}`,
    playtime_2weeks: 10 + i,
    playtime_forever: 1000 - i,
  })),
})

/** Total playtime private: Steam answers 0 minutes for every game. */
const privatePlaytime = (m: SteamData): SteamData => ({
  ...m,
  games: m.games.map((g) => ({ ...g, playtime_forever: 0 })),
  statistics: { ...m.statistics, totalPlaytime: 0, favoriteGame: null, topGames: [] },
})

const VARIANTS = {
  mock: (m: SteamData): SteamData => m,
  "12 games": (m: SteamData): SteamData => many(m, 12),
  // Three rows of a half grid, the last with one cover
  "7 games": (m: SteamData): SteamData => many(m, 7),
  "no covers": (m: SteamData): SteamData => ({ ...m, games: m.games.map((g) => ({ ...g, header_image: undefined })) }),
  // No game played in the last two weeks: no featured game, no recent games
  "no featured": (m: SteamData): SteamData => ({ ...m, games: m.games.map((g) => ({ ...g, playtime_2weeks: 0 })) }),
  "private playtime": privatePlaytime,
  "private playtime, no covers": (m: SteamData): SteamData => VARIANTS["no covers"](privatePlaytime(m)),
}

const MEASURED: Array<MeasuredCase<keyof typeof VARIANTS>> = [
  [["statistics"], "default", "half", "mock", {}, [256, 256, 256]],
  [["statistics"], "terminal", "half", "mock", {}, [132, 132, 132]],
  [["statistics"], "default", "full", "mock", {}, [286, 286, 286]],
  [["statistics"], "terminal", "full", "mock", {}, [132, 132, 132]],
  [["statistics"], "default", "half", "mock", { statistics_hide_title: true }, [206, 206, 206]],
  [["statistics"], "terminal", "half", "mock", { statistics_hide_title: true }, [132, 132, 132]],
  [["statistics"], "default", "full", "mock", { statistics_hide_title: true }, [234, 234, 234]],
  [["statistics"], "terminal", "full", "mock", { statistics_hide_title: true }, [132, 132, 132]],
  [["statistics"], "default", "half", "mock", { statistics_show_featured: false }, [150, 150, 150]],
  [["statistics"], "terminal", "half", "mock", { statistics_show_featured: false }, [132, 132, 132]],
  [["statistics"], "default", "full", "mock", { statistics_show_featured: false }, [154, 154, 154]],
  [["statistics"], "terminal", "full", "mock", { statistics_show_featured: false }, [132, 132, 132]],
  [["statistics"], "default", "half", "12 games", {}, [256, 256, 256]],
  [["statistics"], "terminal", "half", "12 games", {}, [132, 132, 132]],
  [["statistics"], "default", "full", "12 games", {}, [286, 286, 286]],
  [["statistics"], "terminal", "full", "12 games", {}, [132, 132, 132]],
  [["statistics"], "default", "half", "7 games", {}, [256, 256, 256]],
  [["statistics"], "terminal", "half", "7 games", {}, [132, 132, 132]],
  [["statistics"], "default", "full", "7 games", {}, [286, 286, 286]],
  [["statistics"], "terminal", "full", "7 games", {}, [132, 132, 132]],
  [["statistics"], "default", "half", "no covers", {}, [256, 256, 256]],
  [["statistics"], "terminal", "half", "no covers", {}, [132, 132, 132]],
  [["statistics"], "default", "full", "no covers", {}, [286, 286, 286]],
  [["statistics"], "terminal", "full", "no covers", {}, [132, 132, 132]],
  [["statistics"], "default", "half", "no featured", {}, [150, 150, 150]],
  [["statistics"], "terminal", "half", "no featured", {}, [132, 132, 132]],
  [["statistics"], "default", "full", "no featured", {}, [154, 154, 154]],
  [["statistics"], "terminal", "full", "no featured", {}, [132, 132, 132]],
  [["recent_games"], "default", "half", "mock", {}, [304, 304, 304]],
  [["recent_games"], "terminal", "half", "mock", {}, [132, 132, 132]],
  [["recent_games"], "default", "full", "mock", {}, [306, 306, 306]],
  [["recent_games"], "terminal", "full", "mock", {}, [132, 132, 132]],
  [["recent_games"], "default", "half", "mock", { recent_games_hide_title: true }, [254, 254, 254]],
  [["recent_games"], "terminal", "half", "mock", { recent_games_hide_title: true }, [132, 132, 132]],
  [["recent_games"], "default", "full", "mock", { recent_games_hide_title: true }, [254, 254, 254]],
  [["recent_games"], "terminal", "full", "mock", { recent_games_hide_title: true }, [132, 132, 132]],
  [["recent_games"], "default", "half", "mock", { recent_games_max: 1 }, [106, 106, 106]],
  [["recent_games"], "terminal", "half", "mock", { recent_games_max: 1 }, [72, 72, 72]],
  [["recent_games"], "default", "full", "mock", { recent_games_max: 1 }, [108, 108, 108]],
  [["recent_games"], "terminal", "full", "mock", { recent_games_max: 1 }, [72, 72, 72]],
  [["recent_games"], "default", "half", "mock", { recent_games_max: 20 }, [304, 304, 304]],
  [["recent_games"], "terminal", "half", "mock", { recent_games_max: 20 }, [132, 132, 132]],
  [["recent_games"], "default", "full", "mock", { recent_games_max: 20 }, [306, 306, 306]],
  [["recent_games"], "terminal", "full", "mock", { recent_games_max: 20 }, [132, 132, 132]],
  [["recent_games"], "default", "half", "mock", { recent_games_style: "compact" }, [282, 282, 282]],
  [["recent_games"], "terminal", "half", "mock", { recent_games_style: "compact" }, [132, 132, 132]],
  [["recent_games"], "default", "full", "mock", { recent_games_style: "compact" }, [206, 206, 206]],
  [["recent_games"], "terminal", "full", "mock", { recent_games_style: "compact" }, [132, 132, 132]],
  [["recent_games"], "default", "half", "12 games", {}, [370, 370, 370]],
  [["recent_games"], "terminal", "half", "12 games", {}, [152, 152, 152]],
  [["recent_games"], "default", "full", "12 games", {}, [372, 372, 372]],
  [["recent_games"], "terminal", "full", "12 games", {}, [152, 152, 152]],
  [["recent_games"], "default", "half", "7 games", {}, [370, 370, 370]],
  [["recent_games"], "terminal", "half", "7 games", {}, [152, 152, 152]],
  [["recent_games"], "default", "full", "7 games", {}, [372, 372, 372]],
  [["recent_games"], "terminal", "full", "7 games", {}, [152, 152, 152]],
  [["recent_games"], "default", "half", "no covers", {}, [304, 304, 304]],
  [["recent_games"], "terminal", "half", "no covers", {}, [132, 132, 132]],
  [["recent_games"], "default", "full", "no covers", {}, [306, 306, 306]],
  [["recent_games"], "terminal", "full", "no covers", {}, [132, 132, 132]],
  [["recent_games"], "default", "half", "no featured", {}, [0, 0, 0]],
  [["recent_games"], "terminal", "half", "no featured", {}, [8, 8, 8]],
  [["recent_games"], "default", "full", "no featured", {}, [0, 0, 0]],
  [["recent_games"], "terminal", "full", "no featured", {}, [8, 8, 8]],
  [["top_games"], "default", "half", "mock", {}, [370, 370, 370]],
  [["top_games"], "terminal", "half", "mock", {}, [152, 152, 152]],
  [["top_games"], "default", "full", "mock", {}, [372, 372, 372]],
  [["top_games"], "terminal", "full", "mock", {}, [152, 152, 152]],
  [["top_games"], "default", "half", "mock", { top_games_hide_title: true }, [320, 320, 320]],
  [["top_games"], "terminal", "half", "mock", { top_games_hide_title: true }, [152, 152, 152]],
  [["top_games"], "default", "full", "mock", { top_games_hide_title: true }, [320, 320, 320]],
  [["top_games"], "terminal", "full", "mock", { top_games_hide_title: true }, [152, 152, 152]],
  [["top_games"], "default", "half", "mock", { top_games_max: 1 }, [106, 106, 106]],
  [["top_games"], "terminal", "half", "mock", { top_games_max: 1 }, [72, 72, 72]],
  [["top_games"], "default", "full", "mock", { top_games_max: 1 }, [108, 108, 108]],
  [["top_games"], "terminal", "full", "mock", { top_games_max: 1 }, [72, 72, 72]],
  [["top_games"], "default", "half", "mock", { top_games_max: 20 }, [370, 370, 370]],
  [["top_games"], "terminal", "half", "mock", { top_games_max: 20 }, [152, 152, 152]],
  [["top_games"], "default", "full", "mock", { top_games_max: 20 }, [372, 372, 372]],
  [["top_games"], "terminal", "full", "mock", { top_games_max: 20 }, [152, 152, 152]],
  [["top_games"], "default", "half", "mock", { top_games_style: "compact" }, [282, 282, 282]],
  [["top_games"], "terminal", "half", "mock", { top_games_style: "compact" }, [152, 152, 152]],
  [["top_games"], "default", "full", "mock", { top_games_style: "compact" }, [371, 371, 371]],
  [["top_games"], "terminal", "full", "mock", { top_games_style: "compact" }, [152, 152, 152]],
  [["top_games"], "default", "half", "12 games", {}, [370, 370, 370]],
  [["top_games"], "terminal", "half", "12 games", {}, [152, 152, 152]],
  [["top_games"], "default", "full", "12 games", {}, [372, 372, 372]],
  [["top_games"], "terminal", "full", "12 games", {}, [152, 152, 152]],
  [["top_games"], "default", "half", "7 games", {}, [370, 370, 370]],
  [["top_games"], "terminal", "half", "7 games", {}, [152, 152, 152]],
  [["top_games"], "default", "full", "7 games", {}, [372, 372, 372]],
  [["top_games"], "terminal", "full", "7 games", {}, [152, 152, 152]],
  [["top_games"], "default", "half", "no covers", {}, [370, 370, 370]],
  [["top_games"], "terminal", "half", "no covers", {}, [152, 152, 152]],
  [["top_games"], "default", "full", "no covers", {}, [372, 372, 372]],
  [["top_games"], "terminal", "full", "no covers", {}, [152, 152, 152]],
  [["top_games"], "default", "half", "no featured", {}, [370, 370, 370]],
  [["top_games"], "terminal", "half", "no featured", {}, [152, 152, 152]],
  [["top_games"], "default", "full", "no featured", {}, [372, 372, 372]],
  [["top_games"], "terminal", "full", "no featured", {}, [152, 152, 152]],
  [["statistics", "recent_games", "top_games"], "default", "half", "mock", {}, [930, 930, 930]],
  [["statistics", "recent_games", "top_games"], "terminal", "half", "mock", {}, [400, 400, 400]],
  [["statistics", "recent_games", "top_games"], "default", "full", "mock", {}, [964, 964, 964]],
  [["statistics", "recent_games", "top_games"], "terminal", "full", "mock", {}, [400, 400, 400]],
  [["statistics", "recent_games", "top_games"], "default", "half", "12 games", {}, [996, 996, 996]],
  [["statistics", "recent_games", "top_games"], "terminal", "half", "12 games", {}, [420, 420, 420]],
  [["statistics", "recent_games", "top_games"], "default", "full", "12 games", {}, [1030, 1030, 1030]],
  [["statistics", "recent_games", "top_games"], "terminal", "full", "12 games", {}, [420, 420, 420]],
  [["statistics", "recent_games", "top_games"], "default", "half", "7 games", {}, [996, 996, 996]],
  [["statistics", "recent_games", "top_games"], "terminal", "half", "7 games", {}, [420, 420, 420]],
  [["statistics", "recent_games", "top_games"], "default", "full", "7 games", {}, [1030, 1030, 1030]],
  [["statistics", "recent_games", "top_games"], "terminal", "full", "7 games", {}, [420, 420, 420]],
  [["statistics", "recent_games", "top_games"], "default", "half", "no covers", {}, [930, 930, 930]],
  [["statistics", "recent_games", "top_games"], "terminal", "half", "no covers", {}, [400, 400, 400]],
  [["statistics", "recent_games", "top_games"], "default", "full", "no covers", {}, [964, 964, 964]],
  [["statistics", "recent_games", "top_games"], "terminal", "full", "no covers", {}, [400, 400, 400]],
  [["statistics", "recent_games", "top_games"], "default", "half", "no featured", {}, [520, 520, 520]],
  [["statistics", "recent_games", "top_games"], "terminal", "half", "no featured", {}, [276, 276, 276]],
  [["statistics", "recent_games", "top_games"], "default", "full", "no featured", {}, [526, 526, 526]],
  [["statistics", "recent_games", "top_games"], "terminal", "full", "no featured", {}, [276, 276, 276]],
  // Measured 22/12/2026 in Chrome 159 alone, its number repeated for the other two
  [["statistics"], "default", "half", "private playtime", {}, [256, 256, 256]],
  [["statistics"], "terminal", "half", "private playtime", {}, [92, 92, 92]],
  [["statistics"], "default", "full", "private playtime", {}, [286, 286, 286]],
  [["statistics"], "terminal", "full", "private playtime", {}, [92, 92, 92]],
  [["statistics"], "default", "half", "private playtime, no covers", {}, [256, 256, 256]],
  [["statistics"], "terminal", "half", "private playtime, no covers", {}, [92, 92, 92]],
  [["statistics"], "default", "full", "private playtime, no covers", {}, [286, 286, 286]],
  [["statistics"], "terminal", "full", "private playtime, no covers", {}, [92, 92, 92]],
  [["top_games"], "default", "half", "private playtime", {}, [0, 0, 0]],
  [["top_games"], "terminal", "half", "private playtime", {}, [8, 8, 8]],
  [["top_games"], "default", "full", "private playtime", {}, [0, 0, 0]],
  [["top_games"], "terminal", "full", "private playtime", {}, [8, 8, 8]],
  [["statistics", "recent_games", "top_games"], "default", "half", "private playtime", {}, [560, 560, 560]],
  [["statistics", "recent_games", "top_games"], "terminal", "half", "private playtime", {}, [216, 216, 216]],
  [["statistics", "recent_games", "top_games"], "default", "full", "private playtime", {}, [592, 592, 592]],
  [["statistics", "recent_games", "top_games"], "terminal", "full", "private playtime", {}, [216, 216, 216]],
]

const plugin = PluginManager.getInstance().get("steam")!
let mock: SteamData

beforeAll(async () => {
  const sections = ["statistics", "recent_games", "top_games"]
  mock = (await plugin.fetchData({ ...plugin.config, sections } as never, true, undefined, true)) as never
})

describe("steam section heights", () => {
  it("covers what Chrome, Firefox and WebKit draw, at most 2px over", () => {
    expect(wrongHeights(plugin, mock, VARIANTS, MEASURED)).toEqual([])
  })

  // Steam lists the library in no useful order, and only the games that are drawn get a cover
  it.each([
    ["top_games", "playtime_forever"],
    ["recent_games", "playtime_2weeks"],
  ] as const)("measures the %s that are drawn, whatever order Steam sent", (section, playtime) => {
    const most = [...many(mock, 12).games].sort((a, b) => b[playtime]! - a[playtime]!)
    const games = most.map((game, i) => (i < 5 ? game : { ...game, header_image: undefined }))
    const height = (list: SteamData["games"]) =>
      plugin.calculateHeight!(
        { ...plugin.config, sections: [section], [`${section}_style`]: "compact" } as never,
        { ...mock, games: list } as never,
        "half"
      )
    expect(height([...games].reverse())).toBe(height(games))
  })
})
