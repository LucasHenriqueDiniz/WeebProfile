import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { PLUGINS_METADATA } from "../metadata"
import { myAnimeListPlugin } from "./index"
import { getMockMyAnimeListData } from "./services/mock-data"

/**
 * The dialog marks the metadata's default for a card with no style saved, and the card draws
 * the renderer's. When the two differed, it marked "Simple (Image grid)" over a compact list.
 */

interface Option {
  key: string
  defaultValue?: unknown
  options?: Array<{ value: string }>
}
const { sections } = PLUGINS_METADATA.myanimelist as unknown as {
  sections: Array<{ id: string; configOptions: Option[] }>
}
const LISTS = sections.flatMap(({ id, configOptions }) =>
  configOptions.filter(({ key }) => key.endsWith("_list_style")).map((option) => ({ section: id, option }))
)

function draw(section: string, style: string, options: Record<string, unknown> = {}) {
  const config = { enabled: true, username: "someone", sections: [section], style, size: "half", ...options } as never
  const data = getMockMyAnimeListData() as never
  return {
    html: renderToStaticMarkup(myAnimeListPlugin.render(config, data) as never),
    height: myAnimeListPlugin.calculateHeight(config, data, "half"),
  }
}

describe.each(["default", "terminal"])("list styles of MyAnimeList (%s)", (style) => {
  it.each(LISTS)("$section: a card with none saved draws the one the dialog marks", ({ section, option }) => {
    expect(draw(section, style)).toEqual(draw(section, style, { [option.key]: option.defaultValue }))
  })
})

describe("list styles of MyAnimeList", () => {
  it("covers the five sections that are lists", () => {
    expect(LISTS.map(({ section }) => section).sort()).toEqual([
      "anime_favorites",
      "character_favorites",
      "last_activity",
      "manga_favorites",
      "people_favorites",
    ])
  })

  it.each(LISTS)("$section: every style is drawn its own way", ({ section, option }) => {
    const styles = option.options!.map(({ value }) => draw(section, "default", { [option.key]: value }).html)
    expect(new Set(styles).size).toBe(option.options!.length)
  })

  it("portraits break a name where its surname ends", () => {
    const config = { enabled: true, sections: ["character_favorites"], character_favorites_list_style: "portraits" }
    const characters = ["Monkey D., Luffy", "Senjougahara, Hitagi", "Noda Megumi", "Guts"].map((name, mal_id) => ({
      name,
      mal_id,
      image: null,
    }))
    const html = renderToStaticMarkup(
      myAnimeListPlugin.render(config as never, { favorites: { characters } } as never) as never
    )
    const lines = [...html.matchAll(/<span class="block truncate[^>]*>([^<]*)</g)].map((match) => match[1])
    expect(lines).toEqual(["Monkey D.", "Luffy", "Senjougahara", "Hitagi", "Noda", "Megumi", "Guts"])
  })

  it.each(["character_favorites", "people_favorites"])("%s: portraits have the whole name under them", (section) => {
    const { html } = draw(section, "default", { [`${section}_list_style`]: "portraits" })
    expect(html).not.toContain("favorite-overlay")
    const { html: simple } = draw(section, "default", { [`${section}_list_style`]: "simple" })
    expect(simple).toContain("favorite-overlay")
  })
})
