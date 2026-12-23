import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"
import type { LastFmData } from "../types"

/** What Last.fm answered to a key without Pro on 22/12/2026: the reason is only in the body. */
const PRO_REQUIRED = {
  error: 33,
  message: "Pro Required - The owner of this API key must have an active Pro subscription to call this method.",
}

const KEY = "0123456789abcdef"

function answer(status: number, body: unknown) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(body, { status, statusText: "Forbidden" }))
}

const generate = (section: string) =>
  PluginManager.getInstance()
    .get("lastfm")!
    .fetchData({ enabled: true, sections: [section] } as never, false, { apiKey: KEY, username: "rj" } as never)

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe("a request Last.fm refuses", () => {
  it.each(["statistics", "recent_tracks", "top_artists", "top_albums", "top_tracks"])(
    "says the key needs a Pro account (%s)",
    async (section) => {
      answer(403, PRO_REQUIRED)
      await expect(generate(section)).rejects.toThrow(/active Last\.fm Pro subscription/)
    }
  )

  it("says the same when the refusal comes with HTTP 200", async () => {
    answer(200, PRO_REQUIRED)
    await expect(generate("statistics")).rejects.toThrow(/active Last\.fm Pro subscription/)
  })

  it("repeats Last.fm's reason for any other refusal, without the key", async () => {
    answer(403, { error: 10, message: "Invalid API key - You must be granted a valid key by last.fm" })
    const error = await generate("statistics").then(
      () => null,
      (e: Error) => e
    )
    expect(error?.message).toContain("Invalid API key - You must be granted a valid key by last.fm (error 10)")
    expect(error?.message).not.toContain("Pro")
    expect(error?.message).not.toContain(KEY)
  })

  it("keeps the HTTP status text when the body gives no reason", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response("<html></html>", { status: 403, statusText: "Forbidden" })
    )
    await expect(generate("statistics")).rejects.toThrow("API request failed: Forbidden")
  })
})

describe("the top track of the statistics", () => {
  const image = (file: string) => [{ size: "small", "#text": `https://lastfm.freetls.fastly.net/i/u/34s/${file}.png` }]
  const STAR = image("2a96cbd8b46e442fc41c2b86b821562f")
  const COVER = image("cover")
  const PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  )
  let calls: string[]

  /** One track heard just now, another played most of all time and a third in the other periods. */
  function serve(answers: Record<string, () => Response> = {}) {
    calls = []
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(input instanceof Request ? input.url : String(input))
      const method = url.searchParams.get("method")
      if (!method) return new Response(PNG, { headers: { "content-type": "image/png" } })
      const period = url.searchParams.get("period")
      calls.push([method, period, url.searchParams.get("limit")].filter(Boolean).join(" "))
      const answer = answers[method]
      if (answer) return answer()
      if (method === "track.getInfo") return Response.json({ track: { album: { image: COVER } } })
      if (method === "user.getinfo") return Response.json({ user: { playcount: "100", artist_count: "9" } })
      if (method === "user.getrecenttracks") {
        return Response.json({
          recenttracks: { track: [{ name: "Just now", artist: { "#text": "B" }, image: COVER }] },
        })
      }
      const name = period === "overall" ? "Most played" : "This week"
      return Response.json({ toptracks: { track: [{ name, artist: { name: "A" }, playcount: "90", image: STAR }] } })
    })
  }

  const card = async (sections: string[], nonEssential: object = {}, style = "default"): Promise<LastFmData> => {
    const config = { enabled: true, sections, nonEssential, style } as never
    const plugin = PluginManager.getInstance().get("lastfm")!
    return (await plugin.fetchData(config, false, { apiKey: KEY, username: "rj" } as never)) as unknown as LastFmData
  }

  it.each([[["statistics"]], [["statistics", "recent_tracks"]]])(
    "is the most played of all time, not the last one heard (%s)",
    async (sections) => {
      serve()
      const { featuredTrack } = await card(sections)

      expect(featuredTrack).toMatchObject({ track: "Most played", artist: "A" })
      expect(featuredTrack?.image).toMatch(/^data:/)
    }
  )

  it("asks once when the top tracks are the ones of all time", async () => {
    serve()
    await card(["statistics", "top_tracks"], { top_tracks_max: 8 })
    expect(calls.filter((call) => call.startsWith("user.gettoptracks"))).toEqual(["user.gettoptracks overall 8"])
  })

  it("asks apart when they are of another period", async () => {
    serve()
    const data = await card(["statistics", "top_tracks"], { top_tracks_period: "7day", top_tracks_max: 8 })

    expect(calls).toContain("user.gettoptracks 7day 8")
    expect(calls).toContain("user.gettoptracks overall 1")
    expect(data.topTracks[0]?.track).toBe("This week")
    expect(data.featuredTrack?.track).toBe("Most played")
  })

  it("asks for nothing when it is hidden", async () => {
    serve()
    expect((await card(["statistics"], { statistics_hide_featured_track: true })).featuredTrack).toBeNull()
    expect(calls).toEqual(["user.getinfo"])
  })

  it("goes without its cover when Last.fm does not give one", async () => {
    serve({ "track.getInfo": () => Response.json({ error: 6, message: "Track not found" }) })
    const { featuredTrack } = await card(["statistics"])

    expect(featuredTrack?.track).toBe("Most played")
    expect(featuredTrack?.image ?? null).toBeNull()
  })

  it("reads a list of one track that comes as the track itself", async () => {
    const track = { name: "Only one", artist: { name: "A" }, playcount: "1", image: COVER }
    serve({ "user.gettoptracks": () => Response.json({ toptracks: { track } }) })
    expect((await card(["statistics"])).featuredTrack?.track).toBe("Only one")
  })

  it("leaves the totals alone when only this request fails", async () => {
    serve({ "user.gettoptracks": () => Response.json({ error: 11, message: "Service Offline" }) })
    expect(await card(["statistics"])).toMatchObject({ featuredTrack: null, statistics: { totalScrobbles: "100" } })
  })

  it("asks for no cover in the terminal style, which draws none", async () => {
    serve()
    expect((await card(["statistics"], {}, "terminal")).featuredTrack?.track).toBe("Most played")
    expect(calls.sort()).toEqual(["user.getinfo", "user.gettoptracks overall 1"])
  })
})
