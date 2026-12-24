// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import { forgetEmbedPrefs, readEmbedAlt, readGithubLogin, writeEmbedAlt, writeGithubLogin } from "./embed-prefs"

describe("forgetEmbedPrefs", () => {
  beforeEach(() => localStorage.clear())

  it("forgets what the deleted account typed, not what another one did", () => {
    writeEmbedAlt("card-1", "My stats")
    writeEmbedAlt("card-2", "My anime")
    writeGithubLogin("deleted", "octocat")
    writeEmbedAlt("card-3", "Not mine")
    writeGithubLogin("other", "hubot")

    forgetEmbedPrefs("deleted", ["card-1", "card-2"])

    expect(readEmbedAlt("card-1")).toBeNull()
    expect(readEmbedAlt("card-2")).toBeNull()
    expect(readGithubLogin("deleted")).toBeNull()
    expect(readEmbedAlt("card-3")).toBe("Not mine")
    expect(readGithubLogin("other")).toBe("hubot")
  })
})
