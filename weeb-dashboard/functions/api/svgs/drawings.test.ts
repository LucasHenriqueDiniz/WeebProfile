import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { getPlatformProxy } from "wrangler"
import type { CloudflareEnv } from "../_shared/auth"

// Only Clerk is replaced. The routes run against a local D1 (workerd's SQLite) built
// from the same migrations production applies.
vi.mock("../_shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../_shared/auth")>()),
  getAuthUserId: async () => "user_a",
}))

const HOSTILE = `<svg viewBox="0 0 415 100"><script>steal()</script><text>kept</text></svg>`
const CLEAN = `<svg viewBox="0 0 415 100"><text>kept</text></svg>`
const BROKEN = `<svg viewBox="0 0 415 100">{{#top 3}}<text>NOT-ANYWHERE</text></svg>`

describe("saving a card with a drawing, on a real D1", { timeout: 60_000 }, () => {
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
    await import("./index")
    await import("./[id]")
  }, 60_000)

  afterAll(async () => {
    await proxy?.dispose()
  })

  const config = (drawing: string) => ({
    github: {
      enabled: true,
      username: "someone",
      sections: ["custom"],
      sectionConfigs: { custom: { custom_design: "own", custom_svg: drawing } },
    },
  })

  async function post(body: Record<string, unknown>) {
    const { onRequestPost } = await import("./index")
    const request = new Request("http://local/api/svgs", { method: "POST", body: JSON.stringify(body) })
    return onRequestPost({ request, env } as never)
  }

  async function put(id: string, body: Record<string, unknown>) {
    const { onRequestPut } = await import("./[id]")
    const request = new Request(`http://local/api/svgs/${id}`, { method: "PUT", body: JSON.stringify(body) })
    return onRequestPut({ request, env, params: { id } } as never)
  }

  const storedRow = (id: string) =>
    env.DB.prepare("SELECT name, plugins_config FROM svgs WHERE id = ?")
      .bind(id)
      .first<{ name: string; plugins_config: string }>()
  const storedDrawing = async (id: string) =>
    JSON.parse((await storedRow(id))!.plugins_config).github.sectionConfigs.custom.custom_svg
  const count = async (table: string) =>
    (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())!.n

  async function create() {
    const response = await post({ name: "Card", pluginsConfig: config(CLEAN) })
    expect(response.status).toBe(201)
    return ((await response.json()) as { svg: { id: string } }).svg.id
  }

  it("stores a hostile drawing clean, on create and on update", async () => {
    const created = await post({ name: "Card", pluginsConfig: config(HOSTILE) })
    expect(created.status).toBe(201)
    const { svg } = (await created.json()) as { svg: { id: string; pluginsConfig: unknown } }
    expect(svg.pluginsConfig).toEqual(config(CLEAN))
    expect(await storedDrawing(svg.id)).toBe(CLEAN)

    const id = await create()
    expect((await put(id, { pluginsConfig: config(HOSTILE) })).status).toBe(200)
    expect(await storedDrawing(id)).toBe(CLEAN)
  })

  it("stores a card with everything as large as it may be: it fits its row", async () => {
    const wide = (length: number) => "\u20ac".repeat(length)
    const pluginsConfig = { ...config(CLEAN), filler: "" }
    pluginsConfig.filler = "x".repeat(1_850_000 - Buffer.byteLength(JSON.stringify(pluginsConfig)))
    const response = await post({
      name: wide(120),
      pluginsConfig,
      uiConfig: { customThemeColors: { a: wide(19_900) } },
      customCss: wide(20_000),
      pluginsOrder: wide(2_000),
      terminalHeaderText: wide(200),
    })
    expect(response.status).toBe(201)
    const { svg } = (await response.json()) as { svg: { id: string } }
    await env.DB.prepare("DELETE FROM svgs WHERE id = ?").bind(svg.id).run()
  })

  it("refuses a broken one and stores or changes nothing", async () => {
    const id = await create()
    const before = await storedRow(id)
    const cards = await count("svgs")

    const created = await post({ name: "Broken", pluginsConfig: config(BROKEN) })
    expect(created.status).toBe(400)
    expect(await created.json()).toMatchObject({ drawing: { plugin: "github", code: "unclosed_block" } })
    expect(await count("svgs")).toBe(cards)

    const updated = await put(id, { name: "Renamed", pluginsConfig: config(BROKEN) })
    expect(updated.status).toBe(400)
    expect(await storedRow(id)).toEqual(before)
  })

  it("leaves the stored drawing alone on an update without pluginsConfig, even one the check would refuse", async () => {
    const id = await create()
    // As a row older than the check.
    await env.DB.prepare("UPDATE svgs SET plugins_config = ? WHERE id = ?")
      .bind(JSON.stringify(config(BROKEN)), id)
      .run()

    expect((await put(id, { isPaused: true })).status).toBe(200)
    expect(await storedDrawing(id)).toBe(BROKEN)
  })

  it("writes a refused drawing nowhere", async () => {
    const { onRequest } = await import("../_middleware")
    const logged = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")]
    const waiting: Promise<unknown>[] = []
    const request = new Request("http://local/api/svgs", {
      method: "POST",
      body: JSON.stringify({ name: "Broken", pluginsConfig: config(BROKEN) }),
    })
    const response = await onRequest({
      request,
      env,
      next: () => post({ name: "Broken", pluginsConfig: config(BROKEN) }),
      waitUntil: (promise: Promise<unknown>) => waiting.push(promise),
    } as never)
    await Promise.all(waiting)

    expect(response.status).toBe(400)
    expect(await count("error_log")).toBe(0)
    for (const spy of logged) {
      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    }
  })

  const sites = (drawing: string) => ({
    websites: {
      enabled: true,
      sections: ["websites"],
      sectionConfigs: { websites: { websites_items: [{ url: "https://a.example" }, { custom_svg: drawing }] } },
    },
  })

  it("stores a site's hostile drawing clean and refuses its broken one, saying which site", async () => {
    const created = await post({ name: "Sites", pluginsConfig: sites(HOSTILE) })
    expect(created.status).toBe(201)
    const { svg } = (await created.json()) as { svg: { id: string } }
    expect(JSON.parse((await storedRow(svg.id))!.plugins_config)).toEqual(sites(CLEAN))

    const refused = await put(svg.id, { pluginsConfig: sites(BROKEN) })
    expect(refused.status).toBe(400)
    expect(await refused.json()).toMatchObject({ drawing: { plugin: "websites", item: 1, code: "unclosed_block" } })
    expect(JSON.parse((await storedRow(svg.id))!.plugins_config)).toEqual(sites(CLEAN))
  })
})
