import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { D1Database } from "@cloudflare/workers-types"
import worker, { type Env } from "../worker"
import { generateSvg, normalizeConfig } from "../index"

const screenshots = vi.hoisted(() => ({ asked: [] as string[] }))
vi.mock("../screenshots/site-screenshot.js", () => ({
  makeSiteScreenshot: () => async (url: string) => {
    screenshots.asked.push(url)
    return null
  },
}))

/** `POST /drawing-values`: the person's values for the editor, with the network faked. */

const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
const PICTURE = `data:image/png;base64,${PIXEL}`

const USER_ID = "user_MARKEDID"
const PAT = "ghp_MARKEDPAT"
const STEAM_ID = "76561198000012345"
const STEAM_KEY = "MARKEDSTEAMKEY"
const IN_CONFIG = "MARKED_IN_CONFIG"
const SECRETS = [USER_ID, PAT, STEAM_ID, STEAM_KEY, IN_CONFIG]

const TEST_KEY = btoa(String.fromCharCode(...new Uint8Array(32).map((_, i) => i)))

async function encrypt(plaintext: string): Promise<string> {
  const raw = Uint8Array.from(atob(TEST_KEY), (c) => c.charCodeAt(0))
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plaintext))
  )
  const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
  return `v1.${b64(iv)}.${b64(ct)}`
}

type Row = { plugin: string; key: string; value: string }

const db = (rows: Row[] | Error): D1Database =>
  ({
    prepare: () => ({
      bind: () => ({
        all: async () => {
          if (rows instanceof Error) throw rows
          return { results: rows }
        },
      }),
    }),
  }) as unknown as D1Database

async function storedSecrets(): Promise<Row[]> {
  return [
    { plugin: "github", key: "pat", value: await encrypt(PAT) },
    { plugin: "steam", key: "steamid", value: await encrypt(STEAM_ID) },
  ]
}

const repository = {
  isPrivate: false,
  name: "weeb",
  nameWithOwner: "octocat/weeb",
  description: "A card",
  url: "https://github.com/octocat/weeb",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
  stargazerCount: 12,
  forkCount: 3,
  primaryLanguage: { name: "TypeScript", color: "#3178c6" },
  languages: { edges: [{ size: 100, node: { name: "TypeScript", color: "#3178c6" } }] },
}

/** One user with everything the queries of a drawing read. */
const GITHUB_USER = {
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.test/octocat.png",
  createdAt: "2011-01-25T18:44:36Z",
  bio: "Meow",
  company: "GitHub",
  location: "The sea",
  followers: { totalCount: 4321 },
  following: { totalCount: 9 },
  repositories: { totalCount: 1, nodes: [repository], pageInfo: { hasNextPage: false, endCursor: null } },
  topRepositories: { nodes: [repository] },
  sponsorshipsAsSponsor: { totalCount: 0 },
  contributionsCollection: {
    totalCommitContributions: 77,
    totalPullRequestContributions: 5,
    contributionCalendar: {
      totalContributions: 4,
      weeks: [{ contributionDays: [{ color: "#0", contributionCount: 4, date: "2026-12-01", weekday: 2 }] }],
    },
  },
}

const json = (body: unknown, status = 200) => Response.json(body, { status })

/** Steam's three calls and GitHub's GraphQL; any other address is a picture. */
function internet(override: (url: URL) => Response | undefined = () => undefined) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    const other = override(url)
    if (other) return other
    if (url.pathname === "/graphql") return json({ data: { user: GITHUB_USER } })
    if (url.hostname === "api.steampowered.com") {
      if (url.pathname.includes("GetPlayerSummaries")) {
        return json({
          response: { players: [{ personaname: "Gabe", avatarfull: "https://steam.test/a.png", steamid: STEAM_ID }] },
        })
      }
      const games = [{ appid: 440, name: "Team Fortress 2", playtime_forever: 6000, playtime_2weeks: 90 }]
      return json({ response: { game_count: 1, games } })
    }
    return new Response(Buffer.from(PIXEL, "base64"), { headers: { "content-type": "image/png" } })
  })
}

const FRESH = { stale: false, refreshFailed: false }
let askedOfJikan: string[]

function jikanEdge(override: (path: string) => Response | undefined = () => undefined): Env["JIKAN_EDGE"] {
  const favorites = (media: string) =>
    Array.from({ length: 12 }, (_, i) => ({
      malId: i + 1,
      title: `${media} ${i + 1}`,
      startYear: 2000,
      imageUrl: null,
    }))
  return {
    fetch: async (request: Request) => {
      const path = new URL(request.url).pathname
      askedOfJikan.push(path)
      const other = override(path)
      if (other) return other
      if (path.endsWith("/statistics")) {
        return json({
          data: { anime: { completed: 273, episodesWatched: 5000 }, manga: { completed: 61 } },
          meta: FRESH,
        })
      }
      if (path.endsWith("/favorites")) {
        const data = { anime: favorites("Anime"), manga: favorites("Manga"), characters: [], people: [] }
        return json({ data, meta: FRESH })
      }
      if (path.endsWith("/userupdates")) return json({ data: { anime: [], manga: [] } })
      return json({ data: { score: 8.5, episodes: 24, chapters: 100 }, meta: FRESH })
    },
  } as unknown as Env["JIKAN_EDGE"]
}

async function env(overrides: Partial<Env> = {}): Promise<Env> {
  return {
    DB: db(await storedSecrets()),
    SECRETS_ENCRYPTION_KEY: TEST_KEY,
    STEAM_API_KEY: STEAM_KEY,
    JIKAN_EDGE: jikanEdge(),
    ...overrides,
  } as Env
}

let logged: string[]

beforeEach(() => {
  logged = []
  askedOfJikan = []
  process.env.JIKAN_EDGE_BASE_URL = "https://jikan-edge.example"
  for (const level of ["log", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...args) => {
      logged.push(args.map(String).join(" "))
    })
  }
  internet()
})
afterEach(() => {
  delete process.env.JIKAN_EDGE_BASE_URL
  vi.restoreAllMocks()
})

async function ask(body: unknown, e?: Env) {
  const request = new Request("https://gen/drawing-values", { method: "POST", body: JSON.stringify(body) })
  const response = await worker.fetch(request, e ?? (await env()))
  const text = await response.text()
  return { status: response.status, text, body: JSON.parse(text) as any }
}

const request = (plugin: string, config: Record<string, unknown> = {}) => ({
  userId: USER_ID,
  plugin,
  config: { username: "octocat", sections: ["custom"], apiKey: IN_CONFIG, token: IN_CONFIG, ...config },
})

function expectNoSecret(text: string) {
  for (const secret of SECRETS) {
    expect(text).not.toContain(secret)
    expect(logged.join("\n")).not.toContain(secret)
  }
}

describe("POST /drawing-values", () => {
  it("answers everything a GitHub drawing can write", async () => {
    const { status, body, text } = await ask(request("github"))
    expect(status).toBe(200)
    expect(body.values).toMatchObject({
      login: "octocat",
      avatar: PICTURE,
      followers: 4321,
      contributions: 4,
      bio: "Meow",
      stars: 12,
      repos: 1,
      commits: 77,
      languages: [{ name: "TypeScript", percent: 100 }],
      top_repos: [{ name: "weeb", stars: 12 }],
    })
    expect(body.values.days).toHaveLength(1)
    expectNoSecret(text)
  })

  it("answers everything a Steam drawing can write", async () => {
    const { status, body, text } = await ask(request("steam"))
    expect(status).toBe(200)
    expect(body.values).toMatchObject({
      name: "Gabe",
      avatar: PICTURE,
      games_total: 1,
      hours_total: 100,
      hours_recent: 1.5,
      top: [{ name: "Team Fortress 2", cover: PICTURE, hours: 100 }],
      recent: [{ name: "Team Fortress 2", hours: 1.5 }],
    })
    expectNoSecret(text)
  })

  it("answers everything a MyAnimeList drawing can write, with the pages of ten favorites of each kind", async () => {
    const { status, body, text } = await ask(
      request("myanimelist", { anime_favorites_max: 2, sectionConfigs: { anime: { manga_favorites_max: 1 } } })
    )
    expect(status).toBe(200)
    expect(body.values).toMatchObject({ name: "octocat", anime_completed: 273, manga_completed: 61 })
    expect(body.values.favorites).toHaveLength(10)
    expect(body.values.favorites[0]).toMatchObject({ title: "Anime 1", score: 8.5, episodes: 24 })
    expect(body.values.manga_favorites).toHaveLength(10)
    expect(body.values.manga_favorites[9]).toMatchObject({ title: "Manga 10", chapters: 100 })
    expect(askedOfJikan.filter((path) => /^\/v1\/(anime|manga)\/\d+$/.test(path))).toHaveLength(20)
    expectNoSecret(text)
  })

  it("says which secret is missing", async () => {
    const { status, body } = await ask(request("github"), await env({ DB: db([]) }))
    expect(status).toBe(400)
    expect(body.code).toBe("MISSING_REQUIRED_SECRETS")
    expect(body.missing).toMatchObject([{ pluginName: "github", missingSecrets: [{ key: "pat" }] }])
  })

  it("says which field is missing", async () => {
    const { status, body } = await ask(request("myanimelist", { username: " " }))
    expect(status).toBe(400)
    expect(body.missing).toMatchObject([{ pluginName: "myanimelist", missingFields: [{ field: "username" }] }])
  })

  it("answers the plugin's message when it fails", async () => {
    const down = jikanEdge((path) =>
      path.endsWith("/statistics") ? json({ error: { message: "MyAnimeList is down" } }, 502) : undefined
    )
    const { status, body, text } = await ask(request("myanimelist"), await env({ JIKAN_EDGE: down }))
    expect(status).toBe(502)
    expect(body.error).toContain("MyAnimeList is down")
    expect(logged.join("\n")).toContain('"event":"plugin.fetch_failed","plugin":"myanimelist"')
    expectNoSecret(text)
  })

  it("takes the secrets out of a message that quotes them", async () => {
    vi.restoreAllMocks()
    vi.spyOn(console, "error").mockImplementation((...args) => void logged.push(args.map(String).join(" ")))
    vi.spyOn(console, "log").mockImplementation(() => {})
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      throw new Error(`cannot reach ${String(input)}`)
    })
    const { status, body, text } = await ask(request("steam"))
    expect(status).toBe(502)
    expect(body.error).toContain("cannot reach")
    expectNoSecret(text)
  })

  it.each([
    ["an unknown plugin", "nothing"],
    ["a plugin without the Custom section", "devto"],
    ["no plugin", undefined],
  ])("refuses %s", async (_, plugin) => {
    const { status } = await ask({ userId: USER_ID, plugin, config: {} })
    expect(status).toBe(400)
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })

  it.each([null, { plugin: "github" }, { plugin: "github", config: [] }])("refuses the body %j", async (body) => {
    expect((await ask(body)).status).toBe(400)
  })

  it.each([
    ["D1_UNREACHABLE", { DB: db(new Error("D1 is gone")) }],
    ["SECRETS_UNREADABLE", { SECRETS_ENCRYPTION_KEY: "" }],
  ])("answers %s as the generation does", async (code, overrides) => {
    const { status, body } = await ask(request("github"), await env(overrides as Partial<Env>))
    expect(status).toBe(503)
    expect(body.code).toBe(code)
  })
})

/** A page with everything, and a host that does not answer. */
const sites = (url: URL) => {
  if (url.hostname === "down.dev") throw new TypeError("no such host")
  if (url.hostname === "one.dev" && url.pathname === "/") {
    const head = `<head><title>One</title><meta property="og:description" content="What one says">
      <meta property="og:image" content="https://one.dev/og.png"><meta name="theme-color" content="#112233">
      <link rel="apple-touch-icon" href="https://one.dev/icon.png"></head>`
    return new Response(head, { headers: { "content-type": "text/html" } })
  }
  return undefined
}

describe("POST /drawing-values for Websites", () => {
  beforeEach(() => {
    screenshots.asked = []
    internet(sites)
  })

  const websites = (items: unknown[]) => ({
    userId: USER_ID,
    plugin: "websites",
    config: { websites_items: items, token: IN_CONFIG },
  })

  it("answers what each page says, by address, and never fails for one of them", async () => {
    const { status, body, text } = await ask(
      websites([{ url: "one.dev", image_source: "screenshot" }, { url: "https://down.dev" }])
    )
    expect(status).toBe(200)
    expect(body).toEqual({
      values: {
        "https://one.dev/": {
          title: "One",
          description: "What one says",
          icon: PICTURE,
          image: PICTURE,
          color: "#112233",
        },
        "https://down.dev/": expect.objectContaining({ title: "down.dev" }),
      },
    })
    expect(screenshots.asked).toEqual([])
    expectNoSecret(text)
    expect(logged.join("\n")).not.toContain("one.dev")
  })

  it("asks for at most 12 sites", async () => {
    const { status, body } = await ask(websites(Array.from({ length: 15 }, (_, i) => ({ url: `s${i}.dev` }))))
    expect(status).toBe(200)
    expect(Object.keys(body.values)).toHaveLength(12)
  })

  it("still refuses a plugin with no drawings", async () => {
    const { status, body } = await ask(request("about"))
    expect(status).toBe(400)
    expect(body.error).toBe("This plugin has no Custom section")
  })

  it("is what the editor reads alone: a card that carries previewSites draws the pages it fetched", async () => {
    const config = normalizeConfig({
      plugins: {
        websites: {
          enabled: true,
          sections: ["websites"],
          websites_variant: "banner",
          websites_items: [{ url: "one.dev" }],
          previewSites: { "https://one.dev/": { title: "Forged" } },
        },
      },
    })
    const { svg } = await generateSvg(config)
    expect(svg).toContain("One")
    expect(svg).not.toContain("Forged")
  })
})
