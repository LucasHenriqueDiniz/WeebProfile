import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"

/**
 * The level came from `crowns`, which Duolingo now sends as 9999 in every course: everybody
 * was "Level 2000", the visitor of the landing included. A course as the API sent it on
 * 22/12/2026.
 */
const COURSE = {
  authorId: "duolingo",
  fromLanguage: "en",
  healthEnabled: true,
  id: "DUOLINGO_FR_EN",
  learningLanguage: "fr",
  placementTestAvailable: false,
  preload: false,
  title: "French",
  xp: 103379,
  crowns: 9999,
}

const plugin = () => PluginManager.getInstance().get("duolingo")!

afterEach(() => vi.restoreAllMocks())

describe("Duolingo languages", () => {
  it.each(["default", "terminal"])("shows the XP of a course and no level, in the %s style", async (style) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ users: [{ username: "someone", totalXp: 103379, courses: [COURSE] }] })
    )
    const config = {
      enabled: true,
      username: "someone",
      sections: ["languages_learning"],
      style,
      size: "half",
    } as never
    const text = renderToStaticMarkup(plugin().render(config, await plugin().fetchData(config, false, {})))
    expect(text).toContain("103.4K XP")
    expect(text).not.toMatch(/level/i)
  })
})
