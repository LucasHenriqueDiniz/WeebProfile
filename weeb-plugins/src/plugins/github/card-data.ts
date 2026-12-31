import type { GithubConfig, GithubData } from "./types"

/**
 * The data the card's own sections draw. Two of them read what another section fetched (the
 * introduction, the activity's organizations; the stargazers, the top repositories), so a
 * drawing that made GitHub be asked for more must not change them.
 */
export function cardData(config: GithubConfig, data: GithubData): GithubData {
  const { sections } = config
  if (!sections.includes("custom")) return data
  return {
    ...data,
    activity: sections.includes("activity") ? data.activity : (undefined as never),
    stargazers: sections.includes("top_repositories") ? data.stargazers : undefined,
  }
}
