// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import { forgetEmbedPrefs, readEmbedAlt, readGithubLogin, writeEmbedAlt, writeGithubLogin } from "./embed-prefs"

describe("forgetEmbedPrefs", () => {
  beforeEach(() => localStorage.clear())

  it("forgets every typed alt text and GitHub login, and nothing else", () => {
    writeEmbedAlt("card-1", "My stats")
    writeEmbedAlt("card-2", "My anime")
    writeGithubLogin("user-1", "octocat")
    localStorage.setItem("i18nextLng", "pt")

    forgetEmbedPrefs()

    expect(readEmbedAlt("card-1")).toBeNull()
    expect(readEmbedAlt("card-2")).toBeNull()
    expect(readGithubLogin("user-1")).toBeNull()
    expect(localStorage.getItem("i18nextLng")).toBe("pt")
  })
})
