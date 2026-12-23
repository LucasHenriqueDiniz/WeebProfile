import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { aniListPlugin } from "./index"
import type { AniListData } from "./types"

/** Fewer than ten covers grow to fill a full-width card, unless the person turned it off. */

function draw(count: number, size: "half" | "full", options: Record<string, unknown> = {}) {
  const favoritesAnime = Array.from({ length: count }, (_, id) => ({ id, title: `Anime ${id}`, cover: null }))
  const config = { enabled: true, username: "someone", sections: ["favorites_anime"], size, ...options } as never
  const data = { username: "someone", favoritesAnime, currentlyWatching: [] } as unknown as AniListData as never
  const html = renderToStaticMarkup(aniListPlugin.render(config, data) as never)
  return {
    columns: /\/ (\d+)\)/.exec(html)?.[1],
    cover: /height:(\d+)px"><\/div>/.exec(html)?.[1],
    height: aniListPlugin.calculateHeight(config, data, size),
  }
}

describe("AniList favorites that fill the card", () => {
  it("is on for a card that never saved the option", () => {
    expect(draw(5, "full")).toEqual({ columns: "5", cover: "200", height: 252 })
    expect(draw(5, "full", { favorites_anime_fill_width: true })).toEqual(draw(5, "full"))
  })

  it.each([false, "false"])("off (%j) keeps the small covers, ten to a row", (value) => {
    expect(draw(5, "full", { favorites_anime_fill_width: value })).toEqual({ columns: "10", cover: "120", height: 172 })
  })

  it("changes nothing in a half card, nor in one with ten covers", () => {
    for (const [count, size] of [
      [5, "half"],
      [10, "full"],
    ] as const) {
      expect(draw(count, size, { favorites_anime_fill_width: false })).toEqual(draw(count, size))
    }
  })
})
