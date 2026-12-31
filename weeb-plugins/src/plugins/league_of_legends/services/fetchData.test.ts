import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { LeagueOfLegendsConfig } from "../types"
import { clearDdragonMemory } from "./ddragon"
import { fetchLeagueOfLegendsData } from "./fetchData"
import { clearRiotPauses } from "./riot"
import { resolveOptions } from "../options"
import { historyRows, lastMatch, matchesOf } from "../views"

const KEY = "RGAPI-test-key"
const PUUID = "puuid-of-the-player"
const ALL = ["ranked", "mastery", "best_champions", "last_match", "match_history", "stats", "roles"]

/** A PNG signature, so the picture passes the magic-byte check. */
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])

const ENDED = 1_790_000_000_000

const participant = (over: Record<string, unknown> = {}) => ({
  puuid: PUUID,
  championId: 103,
  championName: "Ahri",
  win: true,
  kills: 8,
  deaths: 2,
  assists: 11,
  item0: 3020,
  item1: 0,
  totalMinionsKilled: 150,
  neutralMinionsKilled: 10,
  visionScore: 20,
  totalDamageDealtToChampions: 20000,
  teamPosition: "MIDDLE",
  teamId: 100,
  ...over,
})

const match = (info: Record<string, unknown> = {}, me: Record<string, unknown> = {}) => ({
  info: {
    gameDuration: 1800,
    gameEndTimestamp: ENDED,
    queueId: 420,
    gameType: "MATCHED_GAME",
    gameMode: "CLASSIC",
    participants: [
      participant(me),
      { puuid: "someone-else", riotIdGameName: "Stranger Danger", teamId: 100, kills: 4 },
      { puuid: "enemy", riotIdGameName: "The Enemy", teamId: 200, kills: 30 },
    ],
    ...info,
  },
})

type Answer = (url: URL) => Response | Promise<Response> | undefined

interface World {
  region?: string
  ids?: string[]
  matches?: Record<string, unknown>
  entries?: unknown[]
  mastery?: unknown[]
}

/** A fake Riot API and Data Dragon; `custom` answers first. */
function stubRiot(world: World = {}, custom?: Answer) {
  const calls: Array<{ url: URL; headers: Record<string, string> }> = []
  const ids = world.ids ?? ["M1", "M2"]
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input))
      calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> })
      const answer = await custom?.(url)
      if (answer) return answer
      const path = url.pathname
      if (url.hostname === "ddragon.leagueoflegends.com") {
        if (path === "/api/versions.json") return Response.json(["16.24.1"])
        if (path.endsWith("champion.json")) {
          return Response.json({ data: { Ahri: { key: "103", id: "Ahri", name: "Ahri" } } })
        }
        return new Response(PNG, { headers: { "content-type": "image/png" } })
      }
      if (path.includes("/accounts/by-riot-id/")) {
        return Response.json({ puuid: PUUID, gameName: "Poro Snacks", tagLine: "BR1" })
      }
      if (path.includes("/region/by-game/lol/")) return Response.json({ region: world.region ?? "br1" })
      if (path.includes("/summoner/v4/")) return Response.json({ summonerLevel: 312, profileIconId: 588 })
      if (path.includes("/league/v4/")) {
        return Response.json(
          world.entries ?? [
            { queueType: "RANKED_SOLO_5x5", tier: "EMERALD", rank: "II", leaguePoints: 63, wins: 128, losses: 104 },
          ]
        )
      }
      if (path.includes("/champion-mastery/")) {
        return Response.json(world.mastery ?? [{ championId: 103, championLevel: 28, championPoints: 412000 }])
      }
      if (path.endsWith("/ids")) return Response.json(ids.slice(0, Number(url.searchParams.get("count"))))
      if (path.includes("/match/v5/matches/")) {
        const id = path.split("/").pop()!
        return Response.json(world.matches?.[id] ?? match())
      }
      return new Response(null, { status: 404 })
    })
  )
  return calls
}

const riotCalls = (calls: ReturnType<typeof stubRiot>) =>
  calls.filter((call) => call.url.hostname.endsWith(".api.riotgames.com"))

const load = (config: Record<string, unknown> = {}, essential: Record<string, string> | undefined = { apiKey: KEY }) =>
  fetchLeagueOfLegendsData(
    { riot_id: "Poro Snacks#BR1", sections: ALL, ...config } as LeagueOfLegendsConfig,
    false,
    essential
  )

const failure = async (promise: Promise<unknown>): Promise<string> =>
  promise.then(
    () => {
      throw new Error("expected a failure")
    },
    (error: Error) => error.message
  )

beforeEach(() => {
  clearDdragonMemory()
  clearRiotPauses()
  vi.spyOn(console, "warn").mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("region", () => {
  it("asks which platform the player is on when the region is auto", async () => {
    const calls = stubRiot({ region: "euw1" })
    const data = await load()
    expect(data.platform).toBe("euw1")
    const hosts = riotCalls(calls).map((c) => `${c.url.hostname.split(".")[0]} ${c.url.pathname.split("/")[2]}`)
    expect(hosts).toContain("americas account")
    expect(hosts).toContain("euw1 summoner")
    expect(hosts).toContain("europe match")
  })

  it.each([
    ["br1", "americas", "americas"],
    ["na1", "americas", "americas"],
    ["euw1", "europe", "europe"],
    ["me1", "europe", "europe"],
    ["kr", "asia", "asia"],
    // account-v1 has no "sea": Asia answers for accounts, "sea" for matches.
    ["oc1", "asia", "sea"],
    ["sg2", "asia", "sea"],
    ["ph2", "asia", "sea"],
  ])("reads %s from the %s and %s clusters", async (region, accounts, matches) => {
    const calls = stubRiot()
    await load({ region })
    const made = riotCalls(calls)
    expect(made[0]!.url.hostname).toBe(`${accounts}.api.riotgames.com`)
    expect(made.some((c) => c.url.pathname.includes("/region/"))).toBe(false)
    const lists = made.filter((c) => c.url.pathname.includes("/match/"))
    expect(new Set(lists.map((c) => c.url.hostname))).toEqual(new Set([`${matches}.api.riotgames.com`]))
  })

  it("says when the Riot account has no League of Legends region", async () => {
    stubRiot({}, (url) => (url.pathname.includes("/region/") ? new Response(null, { status: 404 }) : undefined))
    expect(await failure(load())).toMatch(/Poro Snacks#BR1 has no League of Legends account/)
  })
})

describe("requests", () => {
  const parts = (calls: ReturnType<typeof stubRiot>) =>
    [...new Set(riotCalls(calls).map((c) => c.url.pathname.split("/").slice(2, 3)[0]!))].sort()

  it.each([
    [["mastery"], ["account", "champion-mastery"]],
    [["last_match"], ["account", "match"]],
    [["match_history"], ["account", "match"]],
    [["stats"], ["account", "match"]],
    [["roles"], ["account", "match"]],
    [["best_champions"], ["account", "match"]],
    [["ranked"], ["account", "champion-mastery", "league", "match", "summoner"]],
  ])("asks for only what %j draws", async (sections, expected) => {
    const calls = stubRiot()
    await load({ sections, region: "br1" })
    expect(parts(calls)).toEqual(expected)
  })

  it("skips the dots' matches and the banner's mastery when the style has none", async () => {
    const calls = stubRiot()
    await load({ sections: ["ranked"], region: "br1", ranked_style: "queues" })
    expect(parts(calls)).toEqual(["account", "league", "summoner"])
  })

  it("asks each queue once, for the longest list, and each match once", async () => {
    const calls = stubRiot()
    await load({ sections: ["stats", "roles", "best_champions", "match_history"], region: "br1", stats_matches: "50" })
    const lists = riotCalls(calls).filter((c) => c.url.pathname.endsWith("/ids"))
    expect(lists.map((c) => c.url.search)).toEqual(["?count=53&type=ranked"])
    expect(riotCalls(calls).filter((c) => /\/matches\/M\d$/.test(c.url.pathname))).toHaveLength(2)
  })

  it("sends the key in the header only", async () => {
    const calls = stubRiot()
    await load()
    for (const call of riotCalls(calls)) {
      expect(call.headers["X-Riot-Token"]).toBe(KEY)
      expect(call.url.href).not.toContain(KEY)
    }
    for (const call of calls.filter((c) => !c.url.hostname.endsWith("riotgames.com"))) {
      expect(call.headers["X-Riot-Token"]).toBeUndefined()
    }
  })
})

describe("matches", () => {
  it("never shows a custom game or a remake", async () => {
    stubRiot({
      ids: ["CUSTOM", "NOQUEUE", "REMAKE", "M1"],
      matches: {
        CUSTOM: match({ gameType: "CUSTOM_GAME", queueId: 0 }, { kills: 99 }),
        NOQUEUE: match({ queueId: 0 }, { kills: 98 }),
        REMAKE: match({}, { gameEndedInEarlySurrender: true, kills: 97 }),
      },
    })
    const data = await load({ sections: ["match_history"] })
    expect(data.matches.map((m) => m.kills)).toEqual([8])
    expect(data.lists.ranked).toEqual([-1, -1, -1, 0])
  })

  it("reads the duration in seconds, or in milliseconds without an end time", async () => {
    stubRiot({
      ids: ["NEW", "OLD"],
      matches: {
        OLD: match({ gameDuration: 1_500_000, gameEndTimestamp: undefined, gameStartTimestamp: ENDED - 9_000_000 }),
      },
    })
    const data = await load({ sections: ["match_history"] })
    expect(data.matches.map((m) => m.duration)).toEqual([1800, 1500])
  })

  it("counts the team's kills and keeps nothing else about the other players", async () => {
    stubRiot()
    const data = await load()
    expect(data.matches[0]!.teamKills).toBe(12)
    expect(data.matches[0]!.items).toEqual([3020])
    const kept = JSON.stringify(data)
    expect(kept).not.toContain(PUUID)
    expect(kept).not.toContain("Stranger Danger")
    expect(kept).not.toContain("The Enemy")
    expect(kept).not.toContain(KEY)
  })
})

describe("rank", () => {
  it("shows flex when only flex is ranked", async () => {
    const calls = stubRiot({
      entries: [{ queueType: "RANKED_FLEX_SR", tier: "GOLD", rank: "I", leaguePoints: 20, wins: 10, losses: 8 }],
    })
    await load({ sections: ["ranked"], region: "br1" })
    expect(riotCalls(calls).find((c) => c.url.pathname.endsWith("/ids"))!.url.search).toContain("queue=440")
  })

  it("draws a player with no rank yet", async () => {
    stubRiot({ entries: [], ids: [] })
    const data = await load({ sections: ["ranked"] })
    expect(data.ranks).toEqual([])
    expect(data.level).toBe(312)
  })

  it("gives Master and above no division", async () => {
    stubRiot({
      entries: [{ queueType: "RANKED_SOLO_5x5", tier: "MASTER", rank: "I", leaguePoints: 512, wins: 1, losses: 1 }],
    })
    const data = await load()
    expect(data.ranks[0]).toMatchObject({ tier: "MASTER", division: "", lp: 512 })
    expect(Object.keys(data.emblems)).toEqual(["MASTER"])
  })
})

describe("errors", () => {
  const status = (part: string, code: number, headers?: Record<string, string>) => (url: URL) =>
    url.hostname.endsWith("riotgames.com") && url.pathname.includes(part)
      ? new Response(null, { status: code, headers })
      : undefined

  it("says the Riot ID was not found", async () => {
    stubRiot({}, status("/accounts/", 404))
    expect(await failure(load())).toBe('League of Legends: Riot ID "Poro Snacks#BR1" was not found.')
  })

  it("says where the account has no League of Legends", async () => {
    stubRiot({}, status("/summoner/", 404))
    expect(await failure(load({ region: "br1" }))).toBe(
      "League of Legends: Poro Snacks#BR1 has no League of Legends account in BR."
    )
  })

  it.each([401, 403])("says the key was refused on a %i, without it", async (code) => {
    stubRiot({}, status("/accounts/", code))
    const message = await failure(load())
    expect(message).toBe(`League of Legends: the server's Riot key was refused (HTTP ${code}).`)
    expect(message).not.toContain(KEY)
  })

  it("says when the server has no key, asking nothing", async () => {
    const calls = stubRiot()
    expect(await failure(load({}, {}))).toBe(
      "League of Legends is unavailable: the server has no Riot API key configured."
    )
    expect(calls).toHaveLength(0)
  })

  /** Fails the first request to the account, then lets it through. */
  const once = (response: () => Response) => {
    let failed = false
    return (url: URL) => {
      if (failed || !url.pathname.includes("/accounts/")) return undefined
      failed = true
      return response()
    }
  }

  it("waits out a short rate limit", async () => {
    const calls = stubRiot(
      {},
      once(() => new Response(null, { status: 429, headers: { "Retry-After": "1" } }))
    )
    await load({ sections: ["mastery"] })
    expect(riotCalls(calls).filter((c) => c.url.pathname.includes("/accounts/"))).toHaveLength(2)
  })

  it("gives up on a long rate limit at once", async () => {
    const calls = stubRiot({}, status("/accounts/", 429, { "Retry-After": "90" }))
    expect(await failure(load())).toBe("League of Legends: Riot API is rate limited (HTTP 429) on the account.")
    expect(riotCalls(calls)).toHaveLength(1)
  })

  it("tries a failing service once more", async () => {
    stubRiot(
      {},
      once(() => new Response(null, { status: 503 }))
    )
    await expect(load({ sections: ["mastery"] })).resolves.toMatchObject({ mastery: [{ level: 28 }] })
  })

  it("fails the card when the service keeps failing", async () => {
    const calls = stubRiot({}, status("/champion-mastery/", 500))
    expect(await failure(load({ sections: ["mastery"], region: "br1" }))).toBe(
      "League of Legends: Riot API failed (HTTP 500) on the champion mastery."
    )
    expect(riotCalls(calls).filter((c) => c.url.pathname.includes("/champion-mastery/"))).toHaveLength(2)
  })

  it("says when the service does not answer in time", async () => {
    stubRiot({}, (url) => {
      if (url.pathname.includes("/accounts/")) throw new DOMException("timed out", "TimeoutError")
      return undefined
    })
    const message = await failure(load())
    expect(message).toBe("League of Legends: Riot API timed out on the account.")
    expect(message).not.toContain(PUUID)
  })

  it("draws the card without a picture that fails", async () => {
    stubRiot({}, (url) => (url.pathname.includes("/img/") ? new Response(null, { status: 404 }) : undefined))
    const data = await load({ sections: ["mastery"] })
    expect(data.images).toEqual({})
    expect(data.mastery).toHaveLength(1)
  })

  it("fails rather than publish a card with every section empty", async () => {
    stubRiot({ ids: [], mastery: [] })
    expect(await failure(load({ sections: ["mastery", "last_match", "stats"] }))).toBe(
      "League of Legends: nothing to show for Poro Snacks#BR1: no games in the chosen queues and no champion mastery."
    )
  })
})

/** M1 to M30, newest first, the kills saying which; `remakes` of them from the start. */
const history = (remakes: number) => {
  const ids = Array.from({ length: 30 }, (_, i) => `M${i + 1}`)
  const matches = Object.fromEntries(
    ids.map((id, i) => [
      id,
      match({ gameEndTimestamp: ENDED - i * 1000 }, { kills: i + 1, gameEndedInEarlySurrender: i < remakes }),
    ])
  )
  return { ids, matches }
}

describe("remakes", () => {
  it.each(["stats", "roles", "best_champions"])("still counts 10 games for %s", async (section) => {
    stubRiot(history(3))
    const data = await load({ sections: [section], region: "br1", [`${section}_matches`]: "10" })
    expect(matchesOf(data, "ranked", 10).map((m) => m.kills)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
  })

  it.each([0, 2, 5])("gives a section the same games with others on (%i remakes)", async (remakes) => {
    const shown = async (sections: string[]) => {
      stubRiot(history(remakes))
      const config = { sections, region: "br1", stats_matches: "50" }
      const data = await load(config)
      const options = resolveOptions(config as LeagueOfLegendsConfig)
      return {
        history: historyRows(data, options).map((m) => m.kills),
        last: lastMatch(data, options)?.kills,
      }
    }
    expect(await shown(["match_history", "last_match"])).toEqual(await shown(["match_history", "last_match", "stats"]))
  })
})

describe("the terminal's podium", () => {
  it("reads as many champions as the person asked for", async () => {
    const calls = stubRiot()
    await load({ sections: ["mastery"], region: "br1", style: "terminal", mastery_style: "podium", mastery_max: 7 })
    expect(riotCalls(calls).find((c) => c.url.pathname.includes("/champion-mastery/"))!.url.search).toBe("?count=7")
  })
})

describe("time", () => {
  /** A clock the test can push forward, and the time each signal was given. */
  const clock = () => {
    const now = Date.now.bind(Date)
    let skew = 0
    vi.spyOn(Date, "now").mockImplementation(() => now() + skew)
    return (ms: number) => {
      skew += ms
    }
  }
  const isImage = (url: URL) => url.pathname.includes("/img/")

  /** An image server that answers only when the request is given up. */
  const hang = (seen: URL[]) => {
    const real = globalThis.fetch
    vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
      const url = new URL(input)
      if (!isImage(url)) return real(input, init)
      seen.push(url)
      return new Promise<Response>((_, reject) => {
        init!.signal!.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))
      })
    })
  }

  it("gives the images only what is left of the card's 50 s", async () => {
    const advance = clock()
    stubRiot({}, (url) => {
      if (url.pathname.includes("/champion-mastery/")) advance(49_700)
      return undefined
    })
    const images: URL[] = []
    hang(images)
    const data = await load({ sections: ["mastery"], region: "br1" })
    expect(images.length).toBeGreaterThan(0)
    expect(data.images).toEqual({})
    expect(data.mastery).toHaveLength(1)
  }, 5_000)

  it("asks for no image once the time is up", async () => {
    const advance = clock()
    stubRiot({}, (url) => {
      if (url.pathname.includes("/champion-mastery/")) advance(51_000)
      return undefined
    })
    const images: URL[] = []
    hang(images)
    const data = await load({ sections: ["mastery"], region: "br1" })
    expect(images).toEqual([])
    expect(data.images).toEqual({})
  }, 5_000)

  it("keeps Data Dragon's version and champion list inside them too", async () => {
    const advance = clock()
    const given: number[] = []
    const timeout = AbortSignal.timeout.bind(AbortSignal)
    const signals = new WeakMap<AbortSignal, number>()
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
      const signal = timeout(ms)
      signals.set(signal, ms)
      return signal
    })
    stubRiot({}, (url) => {
      if (url.pathname.includes("/accounts/")) advance(44_700)
      return undefined
    })
    const real = globalThis.fetch
    vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
      if (input.includes("versions.json") || input.includes("champion.json")) given.push(signals.get(init!.signal!)!)
      return real(input, init)
    })
    await load({ sections: ["mastery"], region: "br1" })
    expect(given).toHaveLength(2)
    for (const ms of given) expect(ms).toBeLessThanOrEqual(5_300)
  })
})
