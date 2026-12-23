/**
 * Codeforces Plugin
 */

import React from "react"
import type { Plugin } from "../shared/types/plugin"
import type { PluginData } from "../../types/index"
import type { CodeforcesConfig, CodeforcesData } from "./types"
import { RenderCodeforces } from "./components/RenderCodeforces"
import { BIG_STATS_HEIGHT } from "../../templates/Default/BigStats"
import { LINE_ROW_HEIGHT } from "../../templates/Default/LineRows"
import { PROBLEMS_SOLVED_HEIGHT } from "./components/ProblemsSolved"
import { fetchCodeforcesData } from "./services/fetchData"

export const codeforcesPlugin: Plugin<CodeforcesConfig, PluginData & CodeforcesData> = {
  name: "codeforces",
  essentialConfigKeys: [],
  config: {
    enabled: false,
    sections: [],
    username: "",
  } as CodeforcesConfig,
  fetchData: async (config: CodeforcesConfig, dev = false) => {
    return (await fetchCodeforcesData(config, dev)) as PluginData & CodeforcesData
  },
  render: (config: CodeforcesConfig, data: PluginData & CodeforcesData) => {
    const style = ((config as any).style || "default") as "default" | "terminal"
    const size = ((config as any).size || "half") as "half" | "full"
    return <RenderCodeforces config={config} data={data as CodeforcesData} style={style} size={size} />
  },
  /**
   * Measured 18/11/2026 in Chrome 158, Firefox 150 and WebKit 26.4 (`audit:heights`);
   * `section-heights.test.ts` pins it. Until then the default style counted the title and its
   * gap as 52px whether the title was shown or not (52px of blank space with it hidden, 2px
   * in half where the gap is 10px), and recent submissions 8px of padding that is not drawn.
   */
  calculateHeight: (config, data, size) => {
    const ne = config.nonEssential || {}
    const cfData = data as CodeforcesData
    const isTerminal = (config as { style?: string }).style === "terminal"
    // DefaultTitle (28px plus `my-1.5`) and the `gap-2.5`/`gap-3` after it.
    const title = (hidden: boolean | undefined): number => (hidden ? 0 : 40 + (size === "full" ? 12 : 10))

    let h = 0
    for (const s of config.sections) {
      if (s === "rating_rank") {
        h += isTerminal ? 64 : title(ne.rating_rank_hide_title) + BIG_STATS_HEIGHT
      } else if (s === "contests_participated") {
        h += isTerminal ? 44 : title(ne.contests_participated_hide_title) + BIG_STATS_HEIGHT
      } else if (s === "problems_solved") {
        const byDifficulty = cfData.problemsSolved?.byDifficulty ?? {}
        const n = Object.values(byDifficulty).filter((count) => (count ?? 0) > 0).length
        // Terminal: the command and the total take 44px, and each difficulty is a 20px
        // line. Default: the total beside its columns.
        h += isTerminal ? 44 + n * 20 : title(ne.problems_solved_hide_title) + PROBLEMS_SOLVED_HEIGHT
      } else if (s === "recent_submissions") {
        const max = ne.recent_submissions_max ?? 5
        const n = Math.min(cfData.recentSubmissions?.length ?? max, max)
        if (n === 0) continue
        h += isTerminal ? 24 + n * 16 : title(ne.recent_submissions_hide_title) + n * LINE_ROW_HEIGHT
      }
    }
    return h
  },
}

export default codeforcesPlugin
