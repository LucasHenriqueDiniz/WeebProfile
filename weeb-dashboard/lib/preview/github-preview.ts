/** Where a card is seen on a page like GitHub's, in a tab of its own. */
export const GITHUB_PREVIEW_PATH = "/dashboard/preview"

export type GithubPreviewSource = { card: string } | { draft: "profile" | "repository" }

export const githubPreviewHref = (source: GithubPreviewSource): string =>
  `${GITHUB_PREVIEW_PATH}?${new URLSearchParams(source as Record<string, string>)}`

export function readGithubPreview(search: string): GithubPreviewSource | null {
  const params = new URLSearchParams(search)
  const card = params.get("card")
  if (card) return { card }
  const draft = params.get("draft")
  return draft === "profile" || draft === "repository" ? { draft } : null
}
