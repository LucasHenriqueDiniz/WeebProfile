import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { getPlatformProxy } from "wrangler"
import type { CloudflareEnv } from "../_shared/auth"

// A card whose key stopped working waits up to 7 nights between tries, and saving a new key did
// not change that. These save a key through the real route, against a local D1 built from the
// migrations, and run the real cron. Only Clerk and the generator are replaced.
vi.mock("../_shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../_shared/auth")>()),
  getAuthUserId: async () => "user_a",
}))

const CRON_SECRET = "test-cron-secret"
const LATER = "2099-01-01T02:07:00.000Z"
const github = { github: { enabled: true, sections: ["profile"] } }
const repository = { github_repo: { enabled: true, sections: ["stats"] } }

describe("saving a plugin key, on a real D1", { timeout: 30_000 }, () => {
  let proxy: Awaited<ReturnType<typeof getPlatformProxy<CloudflareEnv>>>
  let env: CloudflareEnv
  let generates: () => Response | Promise<Response>

  beforeAll(async () => {
    proxy = await getPlatformProxy<CloudflareEnv>({ configPath: "wrangler.toml", persist: false })
    env = {
      ...proxy.env,
      CRON_SECRET,
      SECRETS_ENCRYPTION_KEY: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64"),
      SVG_GENERATOR: { fetch: async () => generates() } as unknown as Fetcher,
    }
    const dir = path.join(__dirname, "../../../drizzle")
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      for (const statement of readFileSync(path.join(dir, file), "utf-8").split("--> statement-breakpoint")) {
        if (statement.trim()) await env.DB.prepare(statement).run()
      }
    }
    const now = new Date().toISOString()
    await env.DB.prepare("INSERT INTO profiles (id, user_id, created_at, updated_at) VALUES ('p', 'user_a', ?, ?)")
      .bind(now, now)
      .run()
    await import("./index")
    await import("../cron/generate-svgs")
    await import("../secrets/[plugin]/[key]")
  }, 60_000)

  beforeEach(async () => {
    await env.DB.prepare("DELETE FROM svgs").run()
    generates = () => Response.json({ success: true, svg: "<svg>new</svg>", pluginErrors: {}, hasErrors: false })
  })

  afterAll(async () => {
    await proxy?.dispose()
  })

  async function seedCard(id: string, pluginsConfig: object, { userId = "user_a", status = "failed" } = {}) {
    await env.DB.prepare(
      "INSERT INTO svgs (id, user_id, slug, name, plugins_config, ui_config, status, fail_count, last_generated_at, next_regeneration_at, updated_at, created_at) VALUES (?, ?, ?, ?, ?, '{}', ?, 4, '2026-12-15T03:07:06.000Z', ?, '2026-12-23T03:07:19.000Z', '2026-11-17T00:00:00.000Z')"
    )
      .bind(id, userId, id, id, JSON.stringify(pluginsConfig), status, LATER)
      .run()
  }

  async function saveKeys(essentialConfigs: Record<string, Record<string, string>>) {
    const { onRequestPut } = await import("./index")
    const request = new Request("http://local/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ essentialConfigs }),
    })
    expect((await onRequestPut({ request, env, waitUntil: () => {} } as never)).status).toBe(200)
  }

  async function runCron() {
    const { onRequestPost } = await import("../cron/generate-svgs")
    const request = new Request("http://local/api/cron/generate-svgs", {
      method: "POST",
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    expect((await onRequestPost({ request, env, waitUntil: () => {} } as never)).status).toBe(200)
  }

  const card = (id: string) =>
    env.DB.prepare("SELECT status, fail_count, next_regeneration_at AS next FROM svgs WHERE id = ?")
      .bind(id)
      .first<{ status: string; fail_count: number; next: string }>()

  it("brings the failed cards that read it back in the next run, the repository ones too", async () => {
    await seedCard("profile", github)
    await seedCard("repository", repository)
    await runCron()
    expect(await card("profile")).toMatchObject({ status: "failed", next: LATER })

    await saveKeys({ github: { pat: "a-new-token" } })
    await runCron()

    expect(await card("profile")).toMatchObject({ status: "completed", fail_count: 0 })
    expect(await card("repository")).toMatchObject({ status: "completed", fail_count: 0 })
  })

  it("waits one night, not a week, when the card fails again", async () => {
    await seedCard("profile", github)
    generates = () =>
      Response.json({ success: true, svg: "<svg/>", pluginErrors: { github: "HTTP 502" }, hasErrors: true })
    await saveKeys({ github: { pat: "a-new-token" } })
    await runCron()

    const { status, fail_count, next } = (await card("profile"))!
    expect([status, fail_count]).toEqual(["failed", 1])
    expect(Date.parse(next) - Date.now()).toBeLessThan(24 * 60 * 60_000)
  })

  it("leaves alone the cards of someone else, the ones that work and the ones without the plugin", async () => {
    await seedCard("someone else's", github, { userId: "user_b" })
    await seedCard("working", github, { status: "completed" })
    await seedCard("other plugin", { steam: { enabled: true, sections: ["statistics"] } })
    await seedCard("plugin turned off", { github: { enabled: false, sections: ["profile"] } })
    await saveKeys({ github: { pat: "a-new-token" } })

    for (const id of ["someone else's", "working", "other plugin", "plugin turned off"]) {
      expect(await card(id), id).toMatchObject({ fail_count: 4, next: LATER })
    }
  })

  it("counts from the new key when it is saved while the card is being generated with the old one", async () => {
    await seedCard("profile", github)
    await env.DB.prepare("UPDATE svgs SET next_regeneration_at = '2026-12-23T02:07:00.000Z'").run()
    let started: string | undefined
    generates = async () => {
      const read = () => env.DB.prepare("SELECT updated_at u FROM svgs").first<string>("u")
      started = (await read())!
      await saveKeys({ github: { pat: "a-new-token" } })
      expect(await read()).toBe(started)
      return Response.json({ success: true, svg: "<svg/>", pluginErrors: { github: "HTTP 401" }, hasErrors: true })
    }
    await runCron()

    expect(started).toBeDefined()
    expect(await card("profile")).toMatchObject({ status: "failed", fail_count: 1 })
  })

  it("saves the key also when a stored card has a plugin without a config", async () => {
    await seedCard("odd", { github: null, steam: { enabled: true, sections: ["statistics"] } })
    await saveKeys({ github: { pat: "a-new-token" } })

    expect(await card("odd")).toMatchObject({ next: LATER })
  })

  it("brings back the repository cards when their own token is removed, and only then", async () => {
    await saveKeys({ github: { pat: "a-token" }, github_repo: { pat: "an-old-token" } })
    await seedCard("repository", repository)
    const remove = async (plugin: string) => {
      const { onRequestDelete } = await import("../secrets/[plugin]/[key]")
      const request = new Request(`http://local/api/secrets/${plugin}/pat`, { method: "DELETE" })
      const params = { plugin, key: "pat" }
      expect((await onRequestDelete({ request, env, params, waitUntil: () => {} } as never)).status).toBe(200)
    }

    await remove("github")
    expect(await card("repository")).toMatchObject({ next: LATER })
    await remove("github_repo")
    expect(await card("repository")).not.toMatchObject({ next: LATER })
  })

  it("does nothing when no key came with the request", async () => {
    await seedCard("profile", github)
    await saveKeys({ github: { pat: "" } })

    expect(await card("profile")).toMatchObject({ fail_count: 4, next: LATER })
  })
})
