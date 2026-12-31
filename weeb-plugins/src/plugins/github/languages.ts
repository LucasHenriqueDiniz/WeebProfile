import type { GithubData } from "./types"

/** The card's languages without the ones the person ignores (comma separated, any case). */
export function withoutIgnoredLanguages(languages: GithubData["languages"], ignore?: string): GithubData["languages"] {
  if (!ignore) return [...languages]
  const ignored = ignore.split(",").map((name) => name.trim().toLowerCase())
  return languages.filter((language) => !ignored.includes(language.name.toLowerCase()))
}
