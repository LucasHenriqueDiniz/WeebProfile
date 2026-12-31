import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { PluginManager } from "../../manager"
import type { MyAnimeListData } from "../types"

/**
 * The card against a fake jikan-edge that answers the way the real one did on 22/12/2026:
 * MyAnimeList refused the favorites page with a bot challenge from 10/12 on, so a known user
 * got the copy of that day (`stale`, `refreshFailed`) and a new one a 502, while the
 * statistics kept arriving fresh. Every card with MyAnimeList stopped updating.
 */

const FRESH = { cached: true, stale: false, refreshFailed: false, fetchedAt: "2026-12-22T14:00:07.023Z" }
const OLD_COPY = { cached: true, stale: true, refreshFailed: true, fetchedAt: "2026-12-10T03:07:08.342Z" }

const STATISTICS = {
  anime: { watching: 2, completed: 273, onHold: 8, dropped: 39, planToWatch: 38, totalEntries: 360, meanScore: 6.37 },
  manga: { reading: 31, completed: 61, onHold: 44, dropped: 85, planToRead: 22, totalEntries: 243 },
}
const FAVORITES = {
  anime: [{ malId: 4224, title: "Toradora!", type: "TV", startYear: 2008, imageUrl: null }],
  manga: [],
  characters: [],
  people: [],
}

const answer =
  (data: unknown, meta: unknown = FRESH) =>
  () =>
    Response.json({ data, meta })
const botChallenge = () =>
  Response.json(
    { error: { code: "UPSTREAM_SUSPICIOUS", message: "MyAnimeList answered this server with a bot challenge" } },
    { status: 502 }
  )

let asked: string[]

function fakeJikanEdge(routes: Record<string, (url: URL) => Response>) {
  asked = []
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    const resource = url.pathname.split("/").pop() ?? ""
    asked.push(resource)
    return routes[resource]?.(url) ?? Response.json({ error: { code: "NOT_FOUND", message: "no" } }, { status: 404 })
  })
}

const myanimelist = () => PluginManager.getInstance().get("myanimelist")!

const card = (sections: string[]) => ({ enabled: true, username: "someone", sections, style: "default", size: "half" })

async function fetchCard(sections: string[]) {
  return (await myanimelist().fetchData(card(sections) as never, false, {} as never)) as unknown as MyAnimeListData
}

const drawn = (sections: string[], data: MyAnimeListData) =>
  renderToStaticMarkup(myanimelist().render(card(sections) as never, data as never))

beforeEach(() => {
  process.env.JIKAN_EDGE_BASE_URL = "https://jikan-edge.example"
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => {
  delete process.env.JIKAN_EDGE_BASE_URL
  vi.restoreAllMocks()
})

describe("a card without favorites", () => {
  it.each([
    ["an old copy", answer(FAVORITES, OLD_COPY)],
    ["a 502", botChallenge],
  ])("does not depend on the favorites page, which answers %s", async (_, favorites) => {
    fakeJikanEdge({ statistics: answer(STATISTICS), favorites })
    const data = await fetchCard(["statistics", "anime_bar"])
    expect(data.statistics.anime.completed).toBe(273)
    expect(drawn(["statistics"], data)).toContain("273")
    expect(asked).toEqual(["statistics"])
  })

  it("still refuses statistics that could not be refreshed", async () => {
    fakeJikanEdge({ statistics: answer(STATISTICS, OLD_COPY) })
    await expect(fetchCard(["statistics"])).rejects.toThrow("refreshFailed")
  })
})

describe("a card with favorites", () => {
  it("draws the copy jikan-edge kept when the page could not be refreshed", async () => {
    fakeJikanEdge({ favorites: answer(FAVORITES, OLD_COPY) })
    const data = await fetchCard(["anime_favorites"])
    expect(data.favorites.anime.map((favorite) => favorite.title)).toEqual(["Toradora!"])
    expect(drawn(["anime_favorites"], data)).toContain("Toradora!")
    expect(asked).not.toContain("statistics")
  })

  it("fails when there is no copy at all, so the last good card stays", async () => {
    fakeJikanEdge({ statistics: answer(STATISTICS), favorites: botChallenge })
    await expect(fetchCard(["statistics", "anime_favorites"])).rejects.toThrow("UPSTREAM_SUSPICIOUS")
    fakeJikanEdge({ favorites: answer(null, OLD_COPY) })
    await expect(fetchCard(["anime_favorites"])).rejects.toThrow("no favorites")
  })

  it("reports the favorites when the statistics failed first, since only they need the card edited", async () => {
    fakeJikanEdge({ statistics: answer(STATISTICS, OLD_COPY), favorites: botChallenge })
    await expect(fetchCard(["statistics", "anime_favorites"])).rejects.toThrow(
      "/favorites HTTP 502 UPSTREAM_SUSPICIOUS"
    )
  })
})

describe("last_activity", () => {
  // Alone it leaves a card of height 0, which the dashboard refuses to publish
  // (svg-generation-validation.ts); next to other plugins the card goes on without it.
  it.each([[["last_activity"]], [["statistics", "last_activity"]]])(
    "is left out when it fails: %j",
    async (sections) => {
      fakeJikanEdge({ statistics: answer(STATISTICS), userupdates: botChallenge })
      const data = await fetchCard(sections)
      expect(data.lastActivityStatus).toBe("unavailable")
      const height = myanimelist().calculateHeight!(card(sections) as never, data as never, "half")
      expect(height > 0).toBe(sections.includes("statistics"))
    }
  )
})

/** What a drawing asks for: the favorites, or the best of the lists where MyAnimeList refuses them. */
describe("a drawing of an account without a copy of its favorites", () => {
  type Title = [title: string, score: number | null, status?: string, updated?: string]
  const list =
    (titles: Title[]) =>
    ({ searchParams }: URL) => {
      const [page, limit] = [Number(searchParams.get("page")), Number(searchParams.get("limit"))]
      const data = titles.map(([title, score, status = "completed", updatedAt = "2020-01-01"], i) => ({
        malId: i + 1,
        title,
        score,
        status,
        updatedAt,
        total: 12,
        imageUrl: null,
      }))
      return Response.json({
        data: data.slice((page - 1) * limit, page * limit),
        meta: { ...FRESH, pagination: { page, limit, total: titles.length } },
      })
    }
  const refused = (code: string, status: number) => () => Response.json({ error: { code, message: "no" } }, { status })
  const fetchDrawing = async (sections: string[]) =>
    (await myanimelist().fetchData(
      { ...card(sections), favorites_or_best: true, anime_favorites_list_style: "detailed" } as never,
      false,
      {} as never
    )) as unknown as MyAnimeListData
  const titles = (data: MyAnimeListData, media: "anime" | "manga" = "anime") =>
    data.favorites_full[media].map((item) => item.title)

  it("shows the titles the person scored highest, the latest first among equals", async () => {
    const animelist = list([
      ["Seven", 7],
      ["Old ten", 10, "completed", "2011-05-01"],
      ["Not seen", 10, "plan to watch"],
      ["New ten", 10, "watching", "2026-05-01"],
      ["No score", null],
    ])
    fakeJikanEdge({ favorites: botChallenge, animelist })
    const data = await fetchDrawing(["anime_favorites"])
    expect(titles(data)).toEqual(["New ten", "Old ten", "Seven", "No score"])
    // With the person's own score, and no request per title
    expect(data.favorites_full.anime[0]).toMatchObject({ score: 10, episodes: 12 })
    expect(asked).toEqual(["favorites", "animelist"])
  })

  it.each([
    ["all of a list of 4 pages", 1200, [1, 2, 3, 4]],
    ["4 pages of a longer one, from its first title to its last", 3177, [1, 4, 8, 11]],
  ])("reads %s", async (_, length, pages) => {
    const long: Title[] = Array.from({ length }, (_, i) => [`Title ${i}`, i === length - 1 ? 10 : 5])
    const read: number[] = []
    const animelist = (url: URL) => {
      read.push(Number(url.searchParams.get("page")))
      return list(long)(url)
    }
    fakeJikanEdge({ favorites: botChallenge, animelist })
    expect(titles(await fetchDrawing(["anime_favorites"]))[0]).toBe(`Title ${length - 1}`)
    expect(read).toEqual(pages)
  })

  it("shows the favorites when there is a copy, and does not read the list", async () => {
    fakeJikanEdge({ favorites: answer(FAVORITES, OLD_COPY), animelist: list([["Other", 10]]) })
    expect(titles(await fetchDrawing(["anime_favorites"]))).toEqual(["Toradora!"])
    expect(asked).not.toContain("animelist")
  })

  it("keeps one list when only the other cannot be read", async () => {
    fakeJikanEdge({
      favorites: botChallenge,
      animelist: list([["Seen", 8]]),
      mangalist: refused("PRIVATE_PROFILE", 403),
    })
    const data = await fetchDrawing(["anime_favorites", "manga_favorites"])
    expect([titles(data), titles(data, "manga")]).toEqual([["Seen"], []])
  })

  it.each([
    ["rate limited", refused("RATE_LIMITED", 429), "RATE_LIMITED"],
    ["unavailable", refused("UPSTREAM_ERROR", 503), "UPSTREAM_ERROR"],
  ])("does not publish half an answer when one list is %s", async (_, mangalist, reason) => {
    fakeJikanEdge({ favorites: botChallenge, animelist: list([["Seen", 8]]), mangalist })
    await expect(fetchDrawing(["anime_favorites", "manga_favorites"])).rejects.toThrow(reason)
  })

  it.each([
    ["the list is private", { favorites: botChallenge, animelist: refused("PRIVATE_PROFILE", 403) }, "PRIVATE_PROFILE"],
    ["the favorites failed some other way", { favorites: refused("UPSTREAM_ERROR", 400) }, "UPSTREAM_ERROR"],
  ])("fails when %s", async (_, routes, reason) => {
    fakeJikanEdge(routes)
    await expect(fetchDrawing(["anime_favorites"])).rejects.toThrow(reason)
  })

  it("fails for what no list has", async () => {
    fakeJikanEdge({ favorites: botChallenge })
    await expect(fetchDrawing(["character_favorites"])).rejects.toThrow("UPSTREAM_SUSPICIOUS")
  })
})
