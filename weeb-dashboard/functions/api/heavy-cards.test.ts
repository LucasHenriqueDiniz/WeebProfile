import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { getPlatformProxy } from "wrangler"
import type { CloudflareEnv } from "./_shared/auth"
import { getDb } from "./_shared/db"
import { retryFailedCards } from "./_shared/retry-failed-cards"

/**
 * A card's row holds up to 2 MB of drawings and pictures, and a Worker has 128 MB for all it
 * reads: what goes over many cards may hold one of them whole, never all. The real routes on a
 * local D1, with each of its answers measured. Only Clerk and the generator are stand-ins.
 */
const session = vi.hoisted(() => ({ userId: null as string | null }))
vi.mock("./_shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./_shared/auth")>()),
  getAuthUserId: async () => session.userId,
}))

const CRON_SECRET = "test-cron-secret"
const HEAVY = 300_000

const DRAWING = `<svg viewBox="0 0 415 100"><path d="${"M0 0".repeat(HEAVY / 4)}"/></svg>`
const CONFIG = {
  github: {
    enabled: true,
    username: "someone",
    sections: ["custom"],
    sectionConfigs: { custom: { custom_design: "own", custom_svg: DRAWING } },
  },
  steam: { enabled: false, sections: [], sectionConfigs: {} },
}

/** The same database, noting how many characters each of its answers has. */
function measured(db: D1Database, answers: number[]): D1Database {
  const statement = (inner: D1PreparedStatement): D1PreparedStatement =>
    new Proxy(inner, {
      get(target, key) {
        const member = Reflect.get(target, key) as unknown
        if (typeof member !== "function") return member
        if (key === "bind") return (...values: unknown[]) => statement(target.bind(...values))
        return async (...given: unknown[]) => {
          const answer: unknown = await member.apply(target, given)
          answers.push(JSON.stringify(answer).length)
          return answer
        }
      },
    })
  return new Proxy(db, {
    get: (target, key) =>
      key === "prepare" ? (query: string) => statement(target.prepare(query)) : Reflect.get(target, key),
  })
}

describe("many heavy cards at once, on a real D1", { timeout: 60_000 }, () => {
  let proxy: Awaited<ReturnType<typeof getPlatformProxy<CloudflareEnv>>>
  let env: CloudflareEnv
  const answers: number[] = []
  const largestAnswer = () => Math.max(...answers)
  /** What the generator is asked, and what happens while it draws. */
  const drawn: Array<{ userId: string; plugins: typeof CONFIG }> = []
  let whileDrawing: () => Promise<unknown> = async () => undefined

  beforeAll(async () => {
    proxy = await getPlatformProxy<CloudflareEnv>({ configPath: "wrangler.toml", persist: false })
    const SVG_GENERATOR = {
      fetch: async (_url: string, init: RequestInit) => {
        drawn.push(JSON.parse(String(init.body)))
        await whileDrawing()
        return Response.json({ success: true, svg: "<svg>new</svg>", pluginErrors: {}, hasErrors: false })
      },
    } as unknown as Fetcher
    env = { ...proxy.env, CRON_SECRET, SVG_GENERATOR, DB: measured(proxy.env.DB, answers) }
    const dir = path.join(__dirname, "../../drizzle")
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      for (const statement of readFileSync(path.join(dir, file), "utf-8").split("--> statement-breakpoint")) {
        if (statement.trim()) await proxy.env.DB.prepare(statement).run()
      }
    }
  }, 120_000)

  afterAll(async () => {
    await proxy?.dispose()
  })

  beforeEach(async () => {
    session.userId = "user_a"
    whileDrawing = async () => undefined
    await proxy.env.DB.batch([proxy.env.DB.prepare("DELETE FROM svgs"), proxy.env.DB.prepare("DELETE FROM templates")])
    answers.length = 0
    drawn.length = 0
  })

  const card = (id: string, config: string = JSON.stringify(CONFIG), status = "pending", next: string | null = null) =>
    proxy.env.DB.prepare(
      "INSERT INTO svgs (id, user_id, slug, name, plugins_config, ui_config, status, next_regeneration_at, updated_at, created_at) VALUES (?1, 'user_a', ?1, ?1, ?2, '{}', ?3, ?4, '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z')"
    )
      .bind(id, config, status, next)
      .run()
  const template = (id: string, config: string = JSON.stringify(CONFIG)) =>
    proxy.env.DB.prepare(
      "INSERT INTO templates (id, user_id, name, plugins_config, ui_config, is_public, created_at) VALUES (?1, 'user_a', ?1, ?2, '{}', 1, '2026-12-01T00:00:00.000Z')"
    )
      .bind(id, config)
      .run()

  async function get(route: "svgs" | "templates", query = "") {
    const { onRequestGet } = route === "svgs" ? await import("./svgs/index") : await import("./templates/index")
    const response = await onRequestGet({ request: new Request(`http://local/api/${route}${query}`), env } as never)
    expect(response.status).toBe(200)
    const rows = ((await response.json()) as Record<string, Array<{ id: string; pluginsConfig: unknown }>>)[route]!
    return Object.fromEntries(rows.map(({ id, pluginsConfig }) => [id, pluginsConfig]))
  }

  it("lists a person's cards by what each plugin shows and whose data it is", async () => {
    for (const id of ["one", "two", "three"]) await card(id)
    const listed = {
      github: { enabled: true, username: "someone", sections: ["custom"] },
      steam: { enabled: false, sections: [] },
    }
    expect(await get("svgs")).toEqual({ one: listed, two: listed, three: listed })
    expect(largestAnswer()).toBeLessThan(HEAVY)
  })

  it("lists the public templates by what each plugin shows, for everybody", async () => {
    for (const id of ["one", "two", "three"]) await template(id)
    const listed = {
      github: { enabled: true, sections: ["custom"], sectionConfigs: {} },
      steam: { enabled: false, sections: [], sectionConfigs: {} },
    }
    for (const [viewer, query] of [
      [null, "?public=true"],
      ["user_b", ""],
    ] as const) {
      session.userId = viewer
      expect(await get("templates", query)).toEqual({ one: listed, two: listed, three: listed })
    }
    session.userId = "user_a"
    expect((await get("templates")).one).toMatchObject({ github: { sections: ["custom"] } })
    expect(largestAnswer()).toBeLessThan(HEAVY)
  })

  // Anyone with an account writes these rows, and one that broke the list would break everybody's
  it("does not let what a template holds weigh on the list or stop it", async () => {
    const junk = "x".repeat(HEAVY)
    const rows: Record<string, unknown> = {
      beside: { github: { enabled: true, sections: ["profile"], junk } },
      sections: { github: { enabled: true, sections: [junk] } },
      text: { github: junk, steam: { enabled: true, sections: ["statistics"] } },
      list: [junk],
      quoted: JSON.stringify({ github: { enabled: true, sections: [junk] } }),
    }
    for (const [id, config] of Object.entries(rows)) await template(id, JSON.stringify(config))
    await template("broken", `{"github": ${junk}`)

    session.userId = null
    expect(await get("templates", "?public=true")).toEqual({
      beside: {},
      sections: {},
      text: { steam: { enabled: true, sections: ["statistics"], sectionConfigs: {} } },
      list: {},
      quoted: {},
      broken: {},
    })
    expect(largestAnswer()).toBeLessThan(HEAVY)
  })

  async function runCron() {
    const { onRequestPost } = await import("./cron/generate-svgs")
    const request = new Request("http://local/api/cron/generate-svgs", {
      method: "POST",
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await onRequestPost({ request, env, waitUntil: () => {} } as never)
    return (await response.json()) as { processed: number; results: { success: number; failed: number } }
  }

  it("draws the night's cards whole, holding one at a time", async () => {
    for (const id of ["one", "two", "three"]) await card(id)
    expect((await runCron()).results).toMatchObject({ success: 3, failed: 0 })
    expect(drawn).toHaveLength(3)
    for (const { plugins } of drawn) {
      expect(plugins.github.sectionConfigs.custom.custom_svg).toBe(DRAWING)
    }
    expect(largestAnswer()).toBeLessThan(2 * HEAVY)
  })

  it("draws a card as it is when its turn comes, and passes over one that is gone", async () => {
    // Drawn in this order: the longest overdue first
    for (const [i, id] of ["first", "changed", "deleted"].entries()) {
      await card(id, JSON.stringify(CONFIG), "completed", `2026-12-0${i + 1}T00:00:00.000Z`)
    }
    const changed = { ...CONFIG, github: { ...CONFIG.github, username: "renamed" } }
    whileDrawing = async () => {
      if (drawn.length > 1) return
      await proxy.env.DB.prepare("UPDATE svgs SET plugins_config = ? WHERE id = 'changed'")
        .bind(JSON.stringify(changed))
        .run()
      await proxy.env.DB.prepare("DELETE FROM svgs WHERE id = 'deleted'").run()
    }
    expect((await runCron()).results).toMatchObject({ success: 2, failed: 0 })
    expect(drawn.map(({ plugins }) => plugins.github.username)).toEqual(["someone", "renamed"])
  })

  it("makes the failed cards of a key due without reading their drawings", async () => {
    for (const id of ["one", "two"]) await card(id, JSON.stringify(CONFIG), "failed", "2027-01-05T00:00:00.000Z")
    const other = JSON.stringify({ ...CONFIG, github: { ...CONFIG.github, enabled: false } })
    await card("other", other, "failed", "2027-01-05T00:00:00.000Z")

    await retryFailedCards(getDb(env), "user_a", ["github"])
    const { results } = await proxy.env.DB.prepare(
      "SELECT id FROM svgs WHERE next_regeneration_at < '2027-01-05' ORDER BY id"
    ).all<{ id: string }>()
    expect(results.map(({ id }) => id)).toEqual(["one", "two"])
    expect(largestAnswer()).toBeLessThan(HEAVY)
  })
})
