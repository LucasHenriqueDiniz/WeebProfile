/**
 * The data of the scene comes from two plugins that already know how to get it: GitHub for
 * the year and the languages, Websites for the projects (each page's title, sentence and
 * picture, screenshots included).
 */

import { fetchGithubData } from "../../github/services/fetchGithub"
import type { GithubConfig } from "../../github/types"
import type { EssentialPluginConfig } from "../../shared/types/base"
import { fetchWebsitesData } from "../../websites/services/fetchData"
import { MAX_SCENE_LANGUAGES, MAX_SCENE_PROJECTS } from "../plugin.metadata"
import type { SceneConfig, SceneData } from "../types"
import { getMockSceneData } from "./mock-data"

/**
 * Sums per week, counted back from today: the last wave is the last seven days. Every day of
 * the window counts, so the total is the one the user's GitHub page shows.
 */
export function weeklyTotals(days: Array<{ count: number }>): number[] {
  const weeks: number[] = []
  for (let end = days.length; end > 0; end -= 7) {
    weeks.unshift(days.slice(Math.max(0, end - 7), end).reduce((sum, day) => sum + day.count, 0))
  }
  return weeks
}

export async function fetchSceneData(
  config: SceneConfig,
  dev = false,
  essentialConfig?: EssentialPluginConfig,
  previewMode = false
): Promise<SceneData> {
  if (dev || previewMode) return getMockSceneData()

  const sections = config.sections ?? []
  const wantsYear = sections.includes("scene_top")
  const wantsLanguages = sections.includes("scene_languages")
  const username = (config.username ?? "").trim()

  const [github, websites] = await Promise.all([
    wantsYear || wantsLanguages
      ? fetchGithubData(
          {
            enabled: true,
            username,
            sections: [...(wantsLanguages ? ["favorite_languages"] : []), ...(wantsYear ? ["isocalendar"] : [])],
            isocalendar_duration: "full_year",
          } as GithubConfig,
          false,
          essentialConfig?.pat as string | undefined
        )
      : null,
    sections.includes("scene_projects")
      ? fetchWebsitesData({
          enabled: true,
          sections: ["websites"],
          websites_items: config.scene_items ?? [],
          websites_max: MAX_SCENE_PROJECTS,
        })
      : null,
  ])

  // GitHub's fetch turns the failure of one section into a warning and goes on. Here that
  // section is the sea: a flat one would replace the user's last good card.
  if (wantsYear && !github?.isocalendar) {
    throw new Error(`GitHub did not return the contributions: ${github?.warnings?.[0]?.message ?? "empty answer"}`)
  }
  if (wantsLanguages && !github?.languages) {
    throw new Error(`GitHub did not return the languages: ${github?.warnings?.[0]?.message ?? "empty answer"}`)
  }

  const languages = github?.languages ?? []
  const bytes = languages.reduce((sum, language) => sum + language.size, 0)
  return {
    username,
    weeks: github?.isocalendar ? weeklyTotals(github.isocalendar.days) : null,
    projects: websites?.websites ?? [],
    languages: [...languages]
      .filter((language) => language.size > 0)
      .sort((a, b) => b.size - a.size)
      .slice(0, MAX_SCENE_LANGUAGES)
      .map(({ name, size }) => ({ name, share: (size / bytes) * 100 })),
  }
}
