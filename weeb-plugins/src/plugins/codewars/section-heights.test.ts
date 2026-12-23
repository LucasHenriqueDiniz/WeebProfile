import { beforeAll, describe, expect, it } from "vitest"
import { PluginManager } from "../manager"
import { type MeasuredCase, wrongHeights } from "../shared/measured-heights"
import type { CodewarsData } from "./types"

/**
 * Height of every Codewars section against what the browsers draw.
 *
 * Until 11/2026 the default style counted each title and its gap as 52px, shown or hidden:
 * 52px of blank space under a section with its title hidden, 2px in half, where the gap is
 * 10px. The lists counted 8px of padding that is not drawn, and the leaderboard 76px for
 * the 100 it draws (24px cut) and 54 in the terminal for 44.
 *
 * `MEASURED` is what Chrome 158, Firefox 150 and WebKit 26.4 (Playwright 1.60) drew on
 * 18/11/2026, measured by `pnpm --filter @weeb/svg-generator audit:heights -- --variants
 * --engine=all` (renderPlugins, theme CSS, no terminal header): each section alone and all
 * of them in one card, with every option that changes the height, and the mock changed as
 * `VARIANTS` says.
 *
 * Measured again on 23/12/2026, after the default style was redrawn, in Chrome 159 and the same Firefox and WebKit.
 */

const ARRAY = <T>(list: T[], n: number, rename: (item: T, i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => rename(list[i % list.length] as T, i))

const VARIANTS = {
  mock: (m: CodewarsData): CodewarsData => m,
  "12 kata": (m: CodewarsData): CodewarsData => ({
    ...m,
    completedKata: ARRAY(m.completedKata!, 12, (k, i) => ({ ...k, id: `k${i}` })),
  }),
  "no position": (m: CodewarsData): CodewarsData => ({ ...m, leaderboardPosition: undefined }),
}

const MEASURED: Array<MeasuredCase<keyof typeof VARIANTS>> = [
  [["rank_honor"], "default", "half", "mock", {}, [100, 100, 100]],
  [["rank_honor"], "terminal", "half", "mock", {}, [64, 64, 64]],
  [["rank_honor"], "default", "full", "mock", {}, [102, 102, 102]],
  [["rank_honor"], "terminal", "full", "mock", {}, [64, 64, 64]],
  [["rank_honor"], "default", "half", "mock", { rank_honor_hide_title: true }, [50, 50, 50]],
  [["rank_honor"], "terminal", "half", "mock", { rank_honor_hide_title: true }, [64, 64, 64]],
  [["rank_honor"], "default", "full", "mock", { rank_honor_hide_title: true }, [50, 50, 50]],
  [["rank_honor"], "terminal", "full", "mock", { rank_honor_hide_title: true }, [64, 64, 64]],
  [["rank_honor"], "default", "half", "12 kata", {}, [100, 100, 100]],
  [["rank_honor"], "terminal", "half", "12 kata", {}, [64, 64, 64]],
  [["rank_honor"], "default", "full", "12 kata", {}, [102, 102, 102]],
  [["rank_honor"], "terminal", "full", "12 kata", {}, [64, 64, 64]],
  [["rank_honor"], "default", "half", "no position", {}, [100, 100, 100]],
  [["rank_honor"], "terminal", "half", "no position", {}, [64, 64, 64]],
  [["rank_honor"], "default", "full", "no position", {}, [102, 102, 102]],
  [["rank_honor"], "terminal", "full", "no position", {}, [64, 64, 64]],
  [["completed_kata"], "default", "half", "mock", {}, [190, 190, 190]],
  [["completed_kata"], "terminal", "half", "mock", {}, [104, 104, 104]],
  [["completed_kata"], "default", "full", "mock", {}, [192, 192, 192]],
  [["completed_kata"], "terminal", "full", "mock", {}, [104, 104, 104]],
  [["completed_kata"], "default", "half", "mock", { completed_kata_hide_title: true }, [140, 140, 140]],
  [["completed_kata"], "terminal", "half", "mock", { completed_kata_hide_title: true }, [104, 104, 104]],
  [["completed_kata"], "default", "full", "mock", { completed_kata_hide_title: true }, [140, 140, 140]],
  [["completed_kata"], "terminal", "full", "mock", { completed_kata_hide_title: true }, [104, 104, 104]],
  [["completed_kata"], "default", "half", "mock", { completed_kata_max: 1 }, [78, 78, 78]],
  [["completed_kata"], "terminal", "half", "mock", { completed_kata_max: 1 }, [40, 40, 40]],
  [["completed_kata"], "default", "full", "mock", { completed_kata_max: 1 }, [80, 80, 80]],
  [["completed_kata"], "terminal", "full", "mock", { completed_kata_max: 1 }, [40, 40, 40]],
  [["completed_kata"], "default", "half", "mock", { completed_kata_max: 50 }, [190, 190, 190]],
  [["completed_kata"], "terminal", "half", "mock", { completed_kata_max: 50 }, [104, 104, 104]],
  [["completed_kata"], "default", "full", "mock", { completed_kata_max: 50 }, [192, 192, 192]],
  [["completed_kata"], "terminal", "full", "mock", { completed_kata_max: 50 }, [104, 104, 104]],
  [["completed_kata"], "default", "half", "12 kata", {}, [190, 190, 190]],
  [["completed_kata"], "terminal", "half", "12 kata", {}, [104, 104, 104]],
  [["completed_kata"], "default", "full", "12 kata", {}, [192, 192, 192]],
  [["completed_kata"], "terminal", "full", "12 kata", {}, [104, 104, 104]],
  [["completed_kata"], "default", "half", "no position", {}, [190, 190, 190]],
  [["completed_kata"], "terminal", "half", "no position", {}, [104, 104, 104]],
  [["completed_kata"], "default", "full", "no position", {}, [192, 192, 192]],
  [["completed_kata"], "terminal", "full", "no position", {}, [104, 104, 104]],
  [["languages_proficiency"], "default", "half", "mock", {}, [174, 174, 174]],
  [["languages_proficiency"], "terminal", "half", "mock", {}, [104, 104, 104]],
  [["languages_proficiency"], "default", "full", "mock", {}, [176, 176, 176]],
  [["languages_proficiency"], "terminal", "full", "mock", {}, [104, 104, 104]],
  [["languages_proficiency"], "default", "half", "mock", { languages_proficiency_hide_title: true }, [124, 124, 124]],
  [["languages_proficiency"], "terminal", "half", "mock", { languages_proficiency_hide_title: true }, [104, 104, 104]],
  [["languages_proficiency"], "default", "full", "mock", { languages_proficiency_hide_title: true }, [124, 124, 124]],
  [["languages_proficiency"], "terminal", "full", "mock", { languages_proficiency_hide_title: true }, [104, 104, 104]],
  [["languages_proficiency"], "default", "half", "mock", { languages_proficiency_max: 1 }, [70, 70, 70]],
  [["languages_proficiency"], "terminal", "half", "mock", { languages_proficiency_max: 1 }, [40, 40, 40]],
  [["languages_proficiency"], "default", "full", "mock", { languages_proficiency_max: 1 }, [72, 72, 72]],
  [["languages_proficiency"], "terminal", "full", "mock", { languages_proficiency_max: 1 }, [40, 40, 40]],
  [["languages_proficiency"], "default", "half", "mock", { languages_proficiency_max: 20 }, [174, 174, 174]],
  [["languages_proficiency"], "terminal", "half", "mock", { languages_proficiency_max: 20 }, [104, 104, 104]],
  [["languages_proficiency"], "default", "full", "mock", { languages_proficiency_max: 20 }, [176, 176, 176]],
  [["languages_proficiency"], "terminal", "full", "mock", { languages_proficiency_max: 20 }, [104, 104, 104]],
  [["languages_proficiency"], "default", "half", "12 kata", {}, [174, 174, 174]],
  [["languages_proficiency"], "terminal", "half", "12 kata", {}, [104, 104, 104]],
  [["languages_proficiency"], "default", "full", "12 kata", {}, [176, 176, 176]],
  [["languages_proficiency"], "terminal", "full", "12 kata", {}, [104, 104, 104]],
  [["languages_proficiency"], "default", "half", "no position", {}, [174, 174, 174]],
  [["languages_proficiency"], "terminal", "half", "no position", {}, [104, 104, 104]],
  [["languages_proficiency"], "default", "full", "no position", {}, [176, 176, 176]],
  [["languages_proficiency"], "terminal", "full", "no position", {}, [104, 104, 104]],
  [["leaderboard_position"], "default", "half", "mock", {}, [100, 100, 100]],
  [["leaderboard_position"], "terminal", "half", "mock", {}, [44, 44, 44]],
  [["leaderboard_position"], "default", "full", "mock", {}, [102, 102, 102]],
  [["leaderboard_position"], "terminal", "full", "mock", {}, [44, 44, 44]],
  [["leaderboard_position"], "default", "half", "mock", { leaderboard_position_hide_title: true }, [50, 50, 50]],
  [["leaderboard_position"], "terminal", "half", "mock", { leaderboard_position_hide_title: true }, [44, 44, 44]],
  [["leaderboard_position"], "default", "full", "mock", { leaderboard_position_hide_title: true }, [50, 50, 50]],
  [["leaderboard_position"], "terminal", "full", "mock", { leaderboard_position_hide_title: true }, [44, 44, 44]],
  [["leaderboard_position"], "default", "half", "12 kata", {}, [100, 100, 100]],
  [["leaderboard_position"], "terminal", "half", "12 kata", {}, [44, 44, 44]],
  [["leaderboard_position"], "default", "full", "12 kata", {}, [102, 102, 102]],
  [["leaderboard_position"], "terminal", "full", "12 kata", {}, [44, 44, 44]],
  [["leaderboard_position"], "default", "half", "no position", {}, [0, 0, 0]],
  [["leaderboard_position"], "terminal", "half", "no position", {}, [0, 0, 0]],
  [["leaderboard_position"], "default", "full", "no position", {}, [0, 0, 0]],
  [["leaderboard_position"], "terminal", "full", "no position", {}, [0, 0, 0]],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "default",
    "half",
    "mock",
    {},
    [564, 564, 564],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "terminal",
    "half",
    "mock",
    {},
    [316, 316, 316],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "default",
    "full",
    "mock",
    {},
    [572, 572, 572],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "terminal",
    "full",
    "mock",
    {},
    [316, 316, 316],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "default",
    "half",
    "12 kata",
    {},
    [564, 564, 564],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "terminal",
    "half",
    "12 kata",
    {},
    [316, 316, 316],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "default",
    "full",
    "12 kata",
    {},
    [572, 572, 572],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "terminal",
    "full",
    "12 kata",
    {},
    [316, 316, 316],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "default",
    "half",
    "no position",
    {},
    [464, 464, 464],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "terminal",
    "half",
    "no position",
    {},
    [272, 272, 272],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "default",
    "full",
    "no position",
    {},
    [470, 470, 470],
  ],
  [
    ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"],
    "terminal",
    "full",
    "no position",
    {},
    [272, 272, 272],
  ],
]

const plugin = PluginManager.getInstance().get("codewars")!
let mock: CodewarsData

beforeAll(async () => {
  const sections = ["rank_honor", "completed_kata", "languages_proficiency", "leaderboard_position"]
  mock = (await plugin.fetchData({ ...plugin.config, sections } as never, true, undefined, true)) as never
})

describe("codewars section heights", () => {
  it("covers what Chrome, Firefox and WebKit draw, at most 2px over", () => {
    expect(wrongHeights(plugin, mock, VARIANTS, MEASURED)).toEqual([])
  })
})
