import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { getPlatformProxy } from "wrangler"
import type { CloudflareEnv } from "./_shared/auth"
import { claimUserSlot, prunePreviewHits, USER_LIMIT } from "./_shared/preview-rate-limit"
import { getDb } from "./_shared/db"
import { MAX_CONFIG_CHARS } from "./drawing-values"

/**
 * POST /api/drawing-values against a real local D1, for the limit's upsert. Only Clerk and
 * the generator are stand-ins.
 */

const session = vi.hoisted(() => ({ userId: "user_a" as string | null }))
vi.mock("./_shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./_shared/auth")>()),
  getAuthUserId: async () => session.userId,
}))

const generator = {
  calls: [] as Array<{ url: string; body: any }>,
  reply: (() => Response.json({ values: { followers: 3 } })) as () => Response,
}
const SVG_GENERATOR = {
  fetch: async (url: string, init: RequestInit) => {
    generator.calls.push({ url, body: JSON.parse(String(init.body)) })
    return generator.reply()
  },
}

const CONFIG = { enabled: true, username: "someone", sections: ["custom"] }
const PICTURE = "data:image/png;base64,iVBORw0KGgo="

describe("POST /api/drawing-values, on a real D1", { timeout: 60_000 }, () => {
  let proxy: Awaited<ReturnType<typeof getPlatformProxy<CloudflareEnv>>>
  let env: CloudflareEnv

  beforeAll(async () => {
    proxy = await getPlatformProxy<CloudflareEnv>({ configPath: "wrangler.toml", persist: false })
    env = { ...proxy.env, SVG_GENERATOR } as unknown as CloudflareEnv
    const dir = path.join(__dirname, "../../drizzle")
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      for (const statement of readFileSync(path.join(dir, file), "utf-8").split("--> statement-breakpoint")) {
        if (statement.trim()) await env.DB.prepare(statement).run()
      }
    }
    await import("./drawing-values")
  }, 120_000)

  afterAll(async () => {
    await proxy?.dispose()
  })

  beforeEach(async () => {
    session.userId = "user_a"
    generator.calls.length = 0
    generator.reply = () => Response.json({ values: { followers: 3 } })
    await env.DB.prepare("DELETE FROM preview_hits").run()
  })

  async function ask(body: unknown) {
    const { onRequestPost } = await import("./drawing-values")
    const request = new Request("http://local/api/drawing-values", { method: "POST", body: JSON.stringify(body) })
    const response = (await onRequestPost({ request, env } as never)) as unknown as Response
    return { response, status: response.status, body: (await response.json()) as any }
  }

  const valid = { plugin: "github", config: CONFIG }

  it("answers 401 without a session, and asks nothing", async () => {
    session.userId = null
    expect((await ask(valid)).status).toBe(401)
    expect(generator.calls).toEqual([])
  })

  it("sends the session's id, never the body's, and answers the values", async () => {
    const { status, body } = await ask({ ...valid, userId: "user_victim" })
    expect(status).toBe(200)
    expect(body).toEqual({ values: { followers: 3 } })
    expect(generator.calls).toEqual([
      { url: "https://svg-generator/drawing-values", body: { userId: "user_a", plugin: "github", config: CONFIG } },
    ])
  })

  it.each([
    ["no body", null],
    ["an unknown plugin", { plugin: "nothing", config: {} }],
    ["a plugin without the section", { plugin: "devto", config: {} }],
    ["a name of the object's prototype", { plugin: "toString", config: {} }],
    ["no config", { plugin: "github" }],
    ["a list as config", { plugin: "github", config: [] }],
    ["a huge config", { plugin: "github", config: { username: "a".repeat(MAX_CONFIG_CHARS) } }],
  ])("answers 400 to %s, without counting it", async (_, body) => {
    expect((await ask(body)).status).toBe(400)
    expect(generator.calls).toEqual([])
    expect((await env.DB.prepare("SELECT * FROM preview_hits").all()).results).toEqual([])
  })

  it("stops reading a body that is too long, without counting it", async () => {
    const chunk = new Uint8Array(64_000).fill(32)
    let sent = 0
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(chunk)
        sent += chunk.length
        if (sent > 10_000_000) controller.close()
      },
    })
    const request = new Request("http://local/api/drawing-values", {
      method: "POST",
      body,
      duplex: "half",
    } as RequestInit)
    const { onRequestPost } = await import("./drawing-values")
    expect((await onRequestPost({ request, env } as never)).status).toBe(400)
    expect(sent).toBeLessThan(1_000_000)
    expect(generator.calls).toEqual([])
    expect((await env.DB.prepare("SELECT * FROM preview_hits").all()).results).toEqual([])
  })

  it("answers 429 at the 21st call of an account", async () => {
    for (let call = 0; call < USER_LIMIT.max; call++) expect((await ask(valid)).status).toBe(200)

    const { response, body } = await ask(valid)
    expect(response.status).toBe(429)
    expect(body.code).toBe("RATE_LIMITED")
    expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(USER_LIMIT.windowSeconds - 60)
    expect(generator.calls).toHaveLength(USER_LIMIT.max)

    // Another account has its own, and no row holds an id
    session.userId = "user_b"
    expect((await ask(valid)).status).toBe(200)
    const { results } = await env.DB.prepare("SELECT bucket FROM preview_hits").all<{ bucket: string }>()
    expect(results).toHaveLength(2)
    for (const { bucket } of results) expect(bucket).toMatch(/^user:[0-9a-f]{64}$/)
  })

  it("is free again after the window, and the prune takes the row", async () => {
    const db = getDb(env)
    const start = new Date("2026-12-30T12:00:00Z")
    const later = (seconds: number) => new Date(start.getTime() + seconds * 1000)
    for (let call = 0; call < USER_LIMIT.max; call++) await claimUserSlot(db, "user_a", start)
    expect(await claimUserSlot(db, "user_a", later(USER_LIMIT.windowSeconds - 1))).toEqual({
      claimed: false,
      retryAfterSeconds: 1,
    })
    expect(await claimUserSlot(db, "user_a", later(USER_LIMIT.windowSeconds))).toEqual({ claimed: true })

    await prunePreviewHits(env, later(2 * 24 * 60 * 60))
    expect((await env.DB.prepare("SELECT * FROM preview_hits").all()).results).toEqual([])
  })

  it("passes on what is missing", async () => {
    const missing = [{ pluginName: "github", missingSecrets: [{ key: "pat", label: "Token" }], missingFields: [] }]
    generator.reply = () =>
      Response.json({ error: "MISSING_REQUIRED_CONFIG", code: "MISSING_REQUIRED_SECRETS", missing }, { status: 400 })
    const { status, body } = await ask(valid)
    expect(status).toBe(400)
    expect(body).toMatchObject({ code: "MISSING_REQUIRED_SECRETS", missing })
  })

  it("passes on the plugin's message, asking once", async () => {
    generator.reply = () => Response.json({ error: "GitHub request failed: network" }, { status: 502 })
    const { status, body } = await ask(valid)
    expect(status).toBe(502)
    expect(body).toEqual({ error: "GitHub request failed: network" })
    expect(generator.calls).toHaveLength(1)
  })

  it.each([
    [
      "D1 unreachable",
      () => Response.json({ code: "D1_UNREACHABLE", details: "the database's own words" }, { status: 503 }),
    ],
    ["a page from the platform", () => new Response("<html></html>", { status: 502 })],
    ["200 without values", () => Response.json({})],
    [
      "a throw",
      () => {
        throw new Error("fetch failed: the address")
      },
    ],
  ])("answers 502 in its own words when the generator gives %s", async (_, reply) => {
    generator.reply = reply
    const { status, body } = await ask(valid)
    expect(status).toBe(502)
    expect(body).toEqual({ error: "The data could not be fetched. Try again shortly." })
  })

  const sites = (items: unknown) => ({ plugin: "websites", config: { websites_items: items } })

  it("takes the sites of Websites, and sends on only what their pages depend on", async () => {
    const items = [
      { url: "one.dev", image_source: "custom", image: "https://one.dev/me.png", title: "Mine", custom_svg: "<svg/>" },
      { url: "two.dev" },
    ]
    expect((await ask(sites(items))).status).toBe(200)
    expect(generator.calls[0]!.body).toEqual({
      userId: "user_a",
      plugin: "websites",
      config: {
        websites_items: [
          { url: "one.dev", image_source: "custom", image: "https://one.dev/me.png" },
          { url: "two.dev" },
        ],
      },
    })
  })

  it.each([
    ["an uploaded picture", sites([{ url: "one.dev", image: PICTURE }])],
    ["one written in capitals, after a space", sites([{ url: "one.dev", image: ` ${PICTURE.toUpperCase()}` }])],
    ["no list of sites", { plugin: "websites", config: {} }],
  ])("answers 400 to Websites with %s, without counting it", async (_, body) => {
    expect((await ask(body)).status).toBe(400)
    expect(generator.calls).toEqual([])
    expect((await env.DB.prepare("SELECT * FROM preview_hits").all()).results).toEqual([])
  })

  it("counts the calls for sites and for a plugin's data together", async () => {
    for (let call = 0; call < USER_LIMIT.max; call++) {
      expect((await ask(call % 2 ? valid : sites([{ url: "one.dev" }]))).status).toBe(200)
    }
    expect((await ask(sites([{ url: "one.dev" }]))).status).toBe(429)
    expect((await ask(valid)).status).toBe(429)
  })
})
