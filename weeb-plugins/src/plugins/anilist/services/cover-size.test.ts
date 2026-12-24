import { afterEach, beforeEach, expect, it, vi } from "vitest"

vi.mock("../../../utils/image-to-base64", () => ({ embedImageOrNull: vi.fn() }))

import { embedImageOrNull } from "../../../utils/image-to-base64"
import type { AniListConfig } from "../types"
import { fetchAniListData } from "./fetchData"

/** AniList's `medium` is 100px wide: enough for the small covers, half of one that fills the card. */

const nodes = (count: number) =>
  Array.from({ length: count }, (_, id) => ({ id, coverImage: { medium: `medium-${id}`, large: `large-${id}` } }))

const covers = async (count: number, options: Partial<AniListConfig>) => {
  const body = { data: { User: { favourites: { anime: { nodes: nodes(count) } } } } }
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body)))
  const config = { enabled: true, sections: ["favorites_anime"], username: "someone", ...options }
  return (await fetchAniListData(config)).favoritesAnime.map(({ cover }) => cover)
}

beforeEach(() => vi.mocked(embedImageOrNull).mockImplementation(async (url) => url ?? null))
afterEach(() => vi.restoreAllMocks())

it("asks for the large cover when it is drawn large", async () => {
  expect(await covers(1, { size: "full" })).toEqual(["large-0"])
})

it.each<[string, number, Partial<AniListConfig>]>([
  ["in a half card", 1, { size: "half" }],
  ["with a full row of ten", 10, { size: "full" }],
  ["with the option off", 1, { size: "full", favorites_anime_fill_width: false }],
  ["in the terminal, which draws none", 1, { size: "full", style: "terminal" }],
  ["without the section on the card", 1, { size: "full", sections: ["statistics"] }],
])("keeps the small one %s", async (_, count, options) => {
  expect((await covers(count, options))[0]).toBe("medium-0")
})

it("falls back to the small one when the large is over the limit", async () => {
  vi.mocked(embedImageOrNull).mockImplementation(async (url) => (url?.startsWith("large") ? null : (url ?? null)))
  expect(await covers(1, { size: "full" })).toEqual(["medium-0"])
})
