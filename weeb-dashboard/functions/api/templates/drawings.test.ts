import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { getPlatformProxy } from "wrangler"
import type { CloudflareEnv } from "../_shared/auth"

// Only Clerk is replaced. The routes run against a local D1 (workerd's SQLite) built
// from the same migrations production applies.
const clerk = vi.hoisted(() => ({ userId: null as string | null }))
vi.mock("../_shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../_shared/auth")>()),
  getAuthUserId: async () => clerk.userId,
}))

const AUTHOR = "user_author"
const HOSTILE = `<svg viewBox="0 0 415 100"><script>steal()</script><text>kept</text></svg>`
const CLEAN = `<svg viewBox="0 0 415 100"><text>kept</text></svg>`
const BROKEN = `<svg viewBox="0 0 415 100">{{#top 3}}<text>broken</text></svg>`

const FIELDS = { title: "typed by the author", sky: "#67dcee", size: 12, who: "@followers" }

const section = (options: Record<string, unknown>) => ({
  enabled: true,
  sections: ["custom"],
  sectionConfigs: { custom: options },
})

// A row written straight in D1, as if older than the check on save.
const OLD_CONFIG = {
  github: section({ custom_design: "own", custom_svg: HOSTILE, custom_fields: FIELDS }),
  steam: section({ custom_design: "own", custom_svg: BROKEN, custom_fields: FIELDS }),
}

const SHARED_FIELDS = { sky: "#67dcee", size: 12 }

describe("templates with drawings, on a real D1", { timeout: 60_000 }, () => {
  let proxy: Awaited<ReturnType<typeof getPlatformProxy<CloudflareEnv>>>
  let env: CloudflareEnv

  beforeAll(async () => {
    proxy = await getPlatformProxy<CloudflareEnv>({ configPath: "wrangler.toml", persist: false })
    env = proxy.env
    const dir = path.join(__dirname, "../../../drizzle")
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      for (const statement of readFileSync(path.join(dir, file), "utf-8").split("--> statement-breakpoint")) {
        if (statement.trim()) await env.DB.prepare(statement).run()
      }
    }
    await env.DB.prepare(
      "INSERT INTO templates (id, user_id, name, plugins_config, ui_config, is_public, created_at) VALUES ('old', ?, 'Old', ?, '{}', 1, ?)"
    )
      .bind(AUTHOR, JSON.stringify(OLD_CONFIG), new Date().toISOString())
      .run()
    await import("./index")
    await import("./[id]")
  }, 60_000)

  afterAll(async () => {
    await proxy?.dispose()
  })

  beforeEach(() => {
    clerk.userId = null
  })

  async function getOne(): Promise<Record<string, any>> {
    const { onRequestGet } = await import("./[id]")
    const request = new Request("http://local/api/templates/old")
    const response = await onRequestGet({ request, env, params: { id: "old" } } as never)
    expect(response.status).toBe(200)
    return ((await response.json()) as { template: Record<string, any> }).template
  }

  async function list(query = ""): Promise<Record<string, any>> {
    const { onRequestGet } = await import("./index")
    const request = new Request(`http://local/api/templates${query}`)
    const response = await onRequestGet({ request, env } as never)
    expect(response.status).toBe(200)
    const { templates } = (await response.json()) as { templates: Record<string, any>[] }
    return templates.find((t) => t.id === "old")!
  }

  async function post(body: Record<string, unknown>) {
    const { onRequestPost } = await import("./index")
    const request = new Request("http://local/api/templates", { method: "POST", body: JSON.stringify(body) })
    return onRequestPost({ request, env } as never)
  }

  async function put(id: string, body: Record<string, unknown>) {
    const { onRequestPut } = await import("./[id]")
    const request = new Request(`http://local/api/templates/${id}`, { method: "PUT", body: JSON.stringify(body) })
    return onRequestPut({ request, env, params: { id } } as never)
  }

  const storedRow = (id: string) =>
    env.DB.prepare("SELECT name, plugins_config FROM templates WHERE id = ?")
      .bind(id)
      .first<{ name: string; plugins_config: string }>()
  const storedDrawing = async (id: string) =>
    JSON.parse((await storedRow(id))!.plugins_config).github.sectionConfigs.custom.custom_svg
  const count = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM templates").first<{ n: number }>())!.n
  const config = (drawing: string) => ({ github: section({ custom_design: "own", custom_svg: drawing }) })

  it("serves another user and a visitor the drawing clean, and a broken one not at all", async () => {
    for (const viewer of [null, "user_other"]) {
      clerk.userId = viewer
      const { pluginsConfig } = await getOne()
      expect(pluginsConfig.github.sectionConfigs).toEqual({
        custom: { custom_design: "own", custom_svg: CLEAN, custom_fields: SHARED_FIELDS },
      })
      expect(pluginsConfig.steam).toEqual({ enabled: true, sections: ["custom"], sectionConfigs: {} })
    }
  })

  it("lists templates without their drawings, for everybody", async () => {
    for (const [viewer, query] of [
      [null, "?public=true"],
      ["user_other", ""],
      ["user_other", "?public=true"],
      [AUTHOR, ""],
      [AUTHOR, "?public=true"],
    ] as const) {
      clerk.userId = viewer
      const template = await list(query)
      expect(JSON.stringify(template)).not.toContain("<svg")
      expect(template.pluginsConfig.github.sections).toEqual(["custom"])
    }
  })

  it("gives its owner the template whole", async () => {
    clerk.userId = AUTHOR
    expect((await getOne()).pluginsConfig).toEqual(OLD_CONFIG)
  })

  it("stores a hostile drawing clean, on create and on update", async () => {
    clerk.userId = AUTHOR
    const created = await post({ name: "New", pluginsConfig: config(HOSTILE) })
    expect(created.status).toBe(201)
    const { id } = ((await created.json()) as { template: { id: string } }).template
    expect(await storedDrawing(id)).toBe(CLEAN)

    await env.DB.prepare("UPDATE templates SET plugins_config = '{}' WHERE id = ?").bind(id).run()
    expect((await put(id, { pluginsConfig: config(HOSTILE) })).status).toBe(200)
    expect(await storedDrawing(id)).toBe(CLEAN)
  })

  it("refuses a broken one and stores or changes nothing", async () => {
    clerk.userId = AUTHOR
    const created = await post({ name: "Kept", pluginsConfig: config(CLEAN) })
    const { id } = ((await created.json()) as { template: { id: string } }).template
    const before = await storedRow(id)
    const rows = await count()

    const refused = await post({ name: "Broken", pluginsConfig: config(BROKEN) })
    expect(refused.status).toBe(400)
    expect(await refused.json()).toMatchObject({ drawing: { plugin: "github", code: "unclosed_block" } })
    expect(await count()).toBe(rows)

    expect((await put(id, { name: "Renamed", pluginsConfig: config(BROKEN) })).status).toBe(400)
    expect(await storedRow(id)).toEqual(before)
  })

  it("leaves the stored config alone on an update without pluginsConfig", async () => {
    clerk.userId = AUTHOR
    const before = (await storedRow("old"))!.plugins_config
    expect((await put("old", { name: "Old" })).status).toBe(200)
    expect((await storedRow("old"))!.plugins_config).toBe(before)
  })
})
