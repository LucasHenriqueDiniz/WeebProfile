import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { describe, expect, it } from "vitest"
import { canStartWith, parseStarter, starterPath, starterSections } from "./starter"

describe("starting a card with plugins already on it", () => {
  it("puts at least one section of each plugin, and only ones it has", () => {
    for (const [id, plugin] of Object.entries(PLUGINS_METADATA)) {
      const known = plugin.sections.map((section) => section.id as string)
      expect(starterSections(id).length, id).toBeGreaterThan(0)
      expect(known, id).toEqual(expect.arrayContaining(starterSections(id)))
    }
  })

  it("reads back the address it writes", () => {
    const path = starterPath(["steam", "github"])
    expect(parseStarter(new URL(path, "https://example.com").searchParams)).toEqual(["steam", "github"])
    expect(starterPath([])).toBe("/dashboard/new/profile")
  })

  it("leaves out what cannot be on a profile card", () => {
    expect(parseStarter(new URLSearchParams("start=github,nope,github,github_repo,constructor"))).toEqual(["github"])
    expect(canStartWith("anilist")).toBe(false)
  })
})
