import { describe, expect, it } from "vitest"
import { githubPreviewHref, readGithubPreview } from "./github-preview"

describe("the address of the preview on GitHub", () => {
  it("says which card it is, saved or being edited", () => {
    for (const source of [{ card: "a b&c" }, { draft: "profile" }, { draft: "repository" }] as const) {
      const { search, pathname } = new URL(githubPreviewHref(source), "https://example.com")
      expect(pathname.startsWith("/dashboard/")).toBe(true)
      expect(readGithubPreview(search)).toEqual(source)
    }
  })

  it("is nothing for an address without one", () => {
    expect(readGithubPreview("")).toBeNull()
    expect(readGithubPreview("?draft=other")).toBeNull()
  })
})
