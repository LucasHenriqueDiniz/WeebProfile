import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { LastFmData } from "../../lastfm/types"
import type { ListenBrainzConfig } from "../types"

/**
 * The ListenBrainz API allows one call a second for the whole application, answers 204 for a
 * statistic it does not have, and from inside Cloudflare it sometimes answers 200 with a web
 * page ("Verifying your browser"). The clock here is fake: what is tested is when each call
 * leaves, how many there are and what the card gets.
 */

const START = Date.parse("2026-12-22T12:00:00Z")
const ALL_SECTIONS = ["recent_tracks", "statistics", "top_artists", "top_albums", "top_tracks"]
const RELEASE = "11111111-1111-1111-1111-111111111111"
const cover = (id: number): string => `https://coverartarchive.org/release/${RELEASE}/${id}-250.jpg`
const caa = (id: number) => ({ caa_id: id, caa_release_mbid: RELEASE })

const json = (body: unknown, headers: Record<string, string> = {}): Response => Response.json(body, { headers })
const noContent = (): Response => new Response(null, { status: 204 })
const webPage = (): Response =>
  new Response("<!doctype html><title>Verifying your browser</title>", { headers: { "content-type": "text/html" } })
const tooMany = (resetIn: string): Response =>
  Response.json({ code: 429 }, { status: 429, headers: { "X-RateLimit-Reset-In": resetIn } })
const unknownUser = (): Response => Response.json({ code: 404, error: "Cannot find user: nobody" }, { status: 404 })
const jpeg = (): Response =>
  new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]), { headers: { "content-type": "image/jpeg" } })

/** What an account with data answers, by the start of the path. */
const ACCOUNT: Record<string, () => Response> = {
  "user/someone/playing-now": () => json({ payload: { count: 0, listens: [], playing_now: true } }),
  "user/someone/listens": () =>
    json({
      payload: {
        count: 2,
        listens: [
          {
            listened_at: Date.parse("2026-12-05T09:07:00Z") / 1000,
            track_metadata: { track_name: "Matched", artist_name: "A", mbid_mapping: caa(1) },
          },
          { listened_at: 1_766_954_220, track_metadata: { track_name: "Not matched", artist_name: "B" } },
        ],
      },
    }),
  "user/someone/listen-count": () => json({ payload: { count: 1500 } }),
  "feedback/user/someone/get-feedback": () => json({ total_count: 12, feedback: [] }),
  "stats/user/someone/artists": () =>
    json({
      payload: {
        total_artist_count: 321,
        artists: [
          { artist_mbid: "a", artist_name: "Artist A", listen_count: 90 },
          { artist_mbid: null, artist_name: "Artist B", listen_count: 80 },
          { artist_mbid: "c", artist_name: "Artist C", listen_count: 70 },
        ],
      },
    }),
  "stats/user/someone/releases": () =>
    json({
      payload: {
        releases: [
          { artist_mbids: ["a"], artist_name: "Artist A", release_name: "A, no cover", listen_count: 50 },
          { artist_mbids: ["a", "x"], artist_name: "Artist A & X", release_name: "A1", listen_count: 40, ...caa(2) },
          { artist_mbids: ["a"], artist_name: "Artist A", release_name: "A2", listen_count: 30, ...caa(3) },
          { artist_mbids: [], artist_name: "Artist B", release_name: "B1", listen_count: 20, ...caa(4) },
        ],
      },
    }),
  "stats/user/someone/recordings": () =>
    json({ payload: { recordings: [{ track_name: "Most played", artist_name: "A", listen_count: 33, ...caa(5) }] } }),
}

interface Call {
  path: string
  /** ms since the start. */
  at: number
}
let calls: Call[]
let coverCalls: string[]
let running: number
let mostRunning: number

type Answer = Response | Promise<Response>
type Api = (path: string, nth: number, signal: AbortSignal) => Answer | undefined

const after = (ms: number, answer: () => Response): Promise<Response> =>
  new Promise((resolve) => setTimeout(() => resolve(answer()), ms))
/** Never answers; like fetch, it ends when the caller gives up. */
const hang = (signal: AbortSignal): Promise<Response> =>
  new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)))

function account(path: string): Response {
  const known = Object.entries(ACCOUNT).find(([start]) => path.startsWith(start))
  if (!known) throw new Error(`the test has no answer for ${path}`)
  return known[1]()
}

/** `api` answers the calls it wants to; the account answers the others. */
function serve(api: Api = () => undefined, covers: (signal: AbortSignal) => Answer = jpeg): void {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input)
    const signal = init!.signal!
    if (url.startsWith("https://coverartarchive.org/")) {
      coverCalls.push(url)
      return covers(signal)
    }
    const path = url.replace("https://api.listenbrainz.org/1/", "")
    calls.push({ path, at: Date.now() - START })
    mostRunning = Math.max(mostRunning, ++running)
    try {
      return await (api(path, calls.length, signal) ?? account(path))
    } finally {
      running--
    }
  })
}

interface Result {
  data?: LastFmData
  error?: Error
  took: number
}
type Options = Partial<ListenBrainzConfig> & Record<string, unknown>

const config = (
  sections: string[],
  { username = "someone", style, size, ...nonEssential }: Options
): ListenBrainzConfig => ({
  enabled: true,
  sections,
  username,
  style,
  size,
  nonEssential,
})

/** Cards of one isolate, all asked for at the same moment. */
async function generateAll(configs: ListenBrainzConfig[]): Promise<Result[]> {
  vi.resetModules()
  const { fetchListenBrainzData } = await import("./fetchData")
  const results = configs.map((one) =>
    fetchListenBrainzData(one).then(
      (data): Result => ({ data, took: Date.now() - START }),
      (error: Error): Result => ({ error, took: Date.now() - START })
    )
  )
  await vi.runAllTimersAsync()
  return Promise.all(results)
}
const generate = async (sections: string[], options: Options = {}): Promise<Result> =>
  (await generateAll([config(sections, options)]))[0]!

beforeEach(() => {
  vi.useFakeTimers({ now: START })
  calls = []
  coverCalls = []
  running = 0
  mostRunning = 0
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  delete (globalThis as { __weebPluginCache?: unknown }).__weebPluginCache
})

describe("the limit of the API", () => {
  it("makes one call at a time, a second apart, and seven for the five sections", async () => {
    serve((path) => after(300, () => account(path)))
    const { data } = await generate(ALL_SECTIONS)

    expect(data?.statistics.totalScrobbles).toBe("1500")
    expect(calls.map(({ at }) => at)).toEqual([0, 1000, 2000, 3000, 4000, 5000, 6000])
    expect(mostRunning).toBe(1)
  })

  it("keeps the second between the calls of two cards drawn by the same isolate", async () => {
    serve()
    await generateAll([config(["recent_tracks"], {}), config(["recent_tracks"], {})])

    expect(calls.map(({ at }) => at)).toEqual([0, 1000, 2000, 3000])
  })

  it("waits for X-RateLimit-Reset-In when no call is left", async () => {
    const last = { "X-RateLimit-Remaining": "0", "X-RateLimit-Reset-In": "7" }
    serve((_, nth) => (nth === 1 ? json({ payload: { listens: [] } }, last) : undefined))
    await generate(["recent_tracks"])

    expect(calls.map(({ at }) => at)).toEqual([0, 7000])
  })

  it("asks again once after a 429, when the API says", async () => {
    serve((_, nth) => (nth === 1 ? tooMany("5") : undefined))
    const { data } = await generate(["recent_tracks"])

    expect(calls.map(({ path, at }) => [path, at])).toEqual([
      ["user/someone/playing-now", 0],
      ["user/someone/playing-now", 5000],
      ["user/someone/listens?count=5", 6000],
    ])
    expect(data?.recentTracks).toHaveLength(2)
  })

  it("holds the call of another card that was already waiting", async () => {
    serve((_, nth) => (nth === 1 ? tooMany("5") : undefined))
    const results = await generateAll([config(["recent_tracks"], {}), config(["recent_tracks"], {})])

    expect(calls.map(({ at }) => at)).toEqual([0, 5000, 6000, 7000, 8000])
    expect(results.every(({ data }) => data?.recentTracks.length === 2)).toBe(true)
  })

  it("fails after a second 429", async () => {
    serve(() => tooMany("5"))
    const { error } = await generate(["recent_tracks"])

    expect(error?.message).toMatch(/ListenBrainz.*429/)
    expect(calls).toHaveLength(2)
  })
})

describe("answers without data", () => {
  it("says that the user does not exist, and stops there", async () => {
    serve(unknownUser)
    const { error } = await generate(ALL_SECTIONS, { username: " nobody " })

    expect(error?.message).toBe('ListenBrainz user "nobody" not found')
    expect(calls).toHaveLength(1)
  })

  it("takes a 204 as an empty list, and leaves out the number of artists it does not know", async () => {
    serve((path) => (path.startsWith("stats/") ? noContent() : undefined))
    const { data } = await generate(ALL_SECTIONS)

    expect(data).toMatchObject({ topArtists: [], topAlbums: [], topTracks: [], featuredTrack: null })
    expect(data?.statistics).toEqual({ totalScrobbles: "1500", totalArtists: undefined, lovedTracks: "12" })
    expect(data?.recentTracks).toHaveLength(2)
  })

  it("gives zeros and empty lists to an account that never listened to anything", async () => {
    serve((path) => {
      if (path.startsWith("stats/")) return noContent()
      if (path.includes("listen-count")) return json({ payload: { count: 0 } })
      if (path.includes("get-feedback")) return json({ total_count: 0 })
      return json({ payload: { count: 0, listens: [] } })
    })
    const { data } = await generate(ALL_SECTIONS)

    expect(data?.statistics).toEqual({ totalScrobbles: "0", totalArtists: "0", lovedTracks: "0" })
    expect(data).toMatchObject({ recentTracks: [], topArtists: [], topAlbums: [], topTracks: [], featuredTrack: null })
  })

  it("waits out a web page and asks again, up to twice", async () => {
    serve((_, nth) => (nth <= 2 ? webPage() : undefined))
    const { data } = await generate(["recent_tracks"])

    expect(calls.map(({ at }) => at)).toEqual([0, 3000, 9000, 10_000])
    expect(data?.recentTracks).toHaveLength(2)
  })

  it("fails as the service being down when the web page keeps coming", async () => {
    serve(webPage)
    const { error } = await generate(["recent_tracks"])

    expect(error?.message).toMatch(/^ListenBrainz API request failed: .*web page/)
    expect(calls).toHaveLength(3)
  })

  it("asks for the username before calling anything", async () => {
    serve()
    const { error } = await generate(["recent_tracks"], { username: "  " })

    expect(error?.message).toMatch(/username is required/)
    expect(calls).toHaveLength(0)
  })
})

describe("time", () => {
  it("gives up on a call after 8 s, asks once more and fails", async () => {
    serve((_path, _nth, signal) => hang(signal))
    const { error, took } = await generate(["recent_tracks"])

    expect(error?.message).toMatch(/ListenBrainz.*no answer in 8 s/)
    expect(calls.map(({ at }) => at)).toEqual([0, 8000])
    expect(took).toBe(16_000)
  })

  it("asks again once after a 5xx", async () => {
    serve((_, nth) => (nth === 1 ? new Response("", { status: 502 }) : undefined))
    expect((await generate(["recent_tracks"])).data?.recentTracks).toHaveLength(2)
    expect(calls).toHaveLength(3)
  })

  it("fails within 35 s when every call is slow", async () => {
    serve((path) => after(7_000, () => account(path)))
    const { error, took } = await generate(ALL_SECTIONS)

    expect(error?.message).toMatch(/^ListenBrainz API request failed/)
    expect(took).toBeLessThanOrEqual(35_000)
  })

  // 60 s is when the dashboard gives up. Twenty covers of 8 s, five at a time, would take 32.
  it("ends in 50 s with slow calls and an archive that never answers, without the covers", async () => {
    const releases = Array.from({ length: 20 }, (_, i) => ({
      artist_name: "A",
      release_name: `Album ${i}`,
      listen_count: 20 - i,
      ...caa(100 + i),
    }))
    serve(
      (path) => after(4_900, () => (path.includes("releases") ? json({ payload: { releases } }) : account(path))),
      (signal) => hang(signal)
    )
    const { data, took } = await generate(ALL_SECTIONS, { top_albums_max: 20, top_albums_style: "list" })

    expect(coverCalls.length).toBeGreaterThan(5)
    expect(data?.topAlbums).toHaveLength(20)
    expect(data?.topAlbums.every(({ image }) => image === null)).toBe(true)
    expect(took).toBeGreaterThan(34_000)
    expect(took).toBeLessThanOrEqual(50_000)
  })
})

describe("what the card shows", () => {
  it("puts the track playing now before the listens, within the maximum", async () => {
    serve((path) =>
      path.includes("playing-now")
        ? json({ payload: { listens: [{ track_metadata: { track_name: "Playing", artist_name: "C" } }] } })
        : undefined
    )
    const { data } = await generate(["recent_tracks"], { recent_tracks_max: 2 })

    expect(data?.recentTracks).toEqual([
      { track: "Playing", artist: "C", date: "now", image: null },
      { track: "Matched", artist: "A", date: "05 Dec 2026, 09:07", image: expect.stringMatching(/^data:image\/jpeg/) },
    ])
    expect(calls[1]?.path).toBe("user/someone/listens?count=2")
  })

  it("does not list twice a track that was sent as a listen while it still plays", async () => {
    const track_metadata = { track_name: "Playing", artist_name: "C" }
    const now = START / 1000
    const recent = async (listened_at: number) => {
      serve((path) => {
        if (path.includes("playing-now")) return json({ payload: { listens: [{ track_metadata }] } })
        const before = { listened_at: now - 900, track_metadata: { track_name: "Before", artist_name: "D" } }
        return json({ payload: { listens: [{ listened_at, track_metadata }, before] } })
      })
      return (await generate(["recent_tracks"])).data?.recentTracks.map(({ track }) => track)
    }

    expect(await recent(now - 120)).toEqual(["Playing", "Before"])
    // Yesterday's is another play.
    expect(await recent(now - 86_400)).toEqual(["Playing", "Playing", "Before"])
  })

  it.each([
    ["default", "half", 5],
    ["default", "full", 13],
    ["grid", "half", 18],
    ["list", "half", 18],
  ])("asks only for the covers the %s style draws, %s", async (top_albums_style, size, drawn) => {
    const releases = Array.from({ length: 18 }, (_, i) => ({
      artist_name: "A",
      release_name: `Album ${i}`,
      listen_count: 20 - i,
      ...caa(100 + i),
    }))
    serve((path) => (path.includes("releases") ? json({ payload: { releases } }) : undefined))
    const { data } = await generate(["top_albums"], { top_albums_max: 20, top_albums_style, size })

    expect(data?.topAlbums).toHaveLength(18)
    expect(coverCalls).toHaveLength(drawn)
  })

  it("leaves a listen without mbid_mapping without a cover", async () => {
    serve()
    const { data } = await generate(["recent_tracks"])

    expect(data?.recentTracks[1]).toMatchObject({ track: "Not matched", image: null })
    expect(coverCalls).toEqual([cover(1)])
  })

  it("gives each artist the cover of their most played album that has one, in the same period", async () => {
    serve()
    const { data } = await generate(["top_artists"], { top_artists_period: "this_year" })

    expect(calls.map(({ path }) => path)).toEqual([
      "stats/user/someone/artists?range=this_year&count=5",
      "stats/user/someone/releases?range=this_year&count=100",
    ])
    expect(coverCalls).toEqual([cover(2), cover(4)])
    expect(data?.topArtists.map(({ artist, image }) => [artist, image !== null])).toEqual([
      ["Artist A", true],
      ["Artist B", true],
      ["Artist C", false],
    ])
    expect(data?.topArtistsInterval).toBe("This year")
  })

  it("asks for a statistic once when two sections use the same period", async () => {
    serve()
    await generate(["statistics", "top_artists", "top_albums", "top_tracks"], {
      top_artists_max: 7,
      top_albums_period: "month",
      top_tracks_period: "nonsense",
    })

    expect(calls.map(({ path }) => path)).toEqual([
      "user/someone/listen-count",
      "feedback/user/someone/get-feedback?score=1&count=1",
      "stats/user/someone/artists?range=all_time&count=7",
      "stats/user/someone/recordings?range=all_time&count=5",
      "stats/user/someone/releases?range=all_time&count=100",
      "stats/user/someone/releases?range=month&count=5",
    ])
  })

  it("does not ask for the most played track when it is hidden", async () => {
    serve()
    const { data } = await generate(["statistics"], { statistics_hide_featured_track: true })

    expect(data?.featuredTrack).toBeNull()
    expect(calls.some(({ path }) => path.includes("recordings"))).toBe(false)
  })

  it("asks for no cover in the terminal style, which draws none", async () => {
    serve()
    const { data } = await generate(["recent_tracks", "top_artists"], { style: "terminal" })

    expect(data?.topArtists).toHaveLength(3)
    expect(coverCalls).toEqual([])
    expect(calls.some(({ path }) => path.includes("releases"))).toBe(false)
  })

  it("keeps the covers for the next generations", async () => {
    const kept = new Map<string, string>()
    ;(globalThis as { __weebPluginCache?: unknown }).__weebPluginCache = {
      get: async (key: string) => kept.get(key) ?? null,
      put: async (key: string, value: string) => void kept.set(key, value),
    }
    serve()
    const first = await generate(["top_albums"])
    const asked = coverCalls.length
    const second = await generate(["top_albums"])

    expect(asked).toBe(3)
    expect(coverCalls).toHaveLength(asked)
    expect(second.data?.topAlbums).toEqual(first.data?.topAlbums)
    // The store of the generator refuses any other key.
    expect([...kept.keys()].every((key) => /^[a-z0-9_][a-z0-9_./-]{0,200}$/.test(key))).toBe(true)
  })
})
