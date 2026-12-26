import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { getPlatformProxy } from "wrangler"
import type { CloudflareEnv } from "../api/_shared/auth"
import { onRequestGet } from "./[id]"

const root = path.join(__dirname, "../..")
const index = readFileSync(path.join(root, "index.html"), "utf-8")
const DRAWN = "24631805e9b581180f00b670638a0fe3"

describe("the page of a template", { timeout: 60_000 }, () => {
  let proxy: Awaited<ReturnType<typeof getPlatformProxy<CloudflareEnv>>>

  beforeAll(async () => {
    proxy = await getPlatformProxy<CloudflareEnv>({ configPath: "wrangler.toml", persist: false })
    const { DB } = proxy.env
    const dir = path.join(root, "drizzle")
    for (const file of readdirSync(dir)
      .filter((name) => name.endsWith(".sql"))
      .sort()) {
      for (const statement of readFileSync(path.join(dir, file), "utf-8").split("--> statement-breakpoint")) {
        if (statement.trim()) await DB.prepare(statement).run()
      }
    }
    const add = (id: string, name: string, isPublic: number) =>
      DB.prepare(
        "INSERT INTO templates (id, user_id, name, description, plugins_config, ui_config, plugins_order, is_public, created_at) VALUES (?, 'user_author', ?, 'Texto guardado', '{}', '{}', 'github', ?, ?)"
      )
        .bind(id, name, isPublic, new Date().toISOString())
        .run()
    await add(DRAWN, "Developer Showcase", 1)
    await add("new-one", 'Mine <"&">', 1)
    await add("private-one", "Not for others", 0)
  }, 60_000)

  afterAll(async () => {
    await proxy?.dispose()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const open = async (id: string, { env, page }: { env?: object; page?: Response } = {}) => {
    const response = await onRequestGet({
      request: new Request(`https://weebprofile.lucashdo.com/templates/${id}`),
      params: { id },
      env: {
        DB: proxy.env.DB,
        ASSETS: { fetch: async (url: URL) => new Response(null, { status: url.pathname.includes(DRAWN) ? 200 : 404 }) },
        ...env,
      },
      next: async () =>
        page ??
        new Response(index, {
          headers: { "content-type": "text/html; charset=utf-8", etag: '"file"', "x-frame-options": "DENY" },
        }),
    } as unknown as Parameters<typeof onRequestGet>[0])
    return response as unknown as Response
  }

  it("says the template's name and text, and shows its own picture", async () => {
    const response = await open(DRAWN)
    const html = await response.text()
    expect(html).toContain("<title>Developer Showcase · WeebProfile</title>")
    expect(html).toContain('property="og:description" content="A developer profile with GitHub activity')
    expect(html).toContain(`property="og:url" content="https://weebprofile.lucashdo.com/templates/${DRAWN}"`)
    expect(html).toContain(`content="https://weebprofile.lucashdo.com/share/template-${DRAWN}.jpg"`)
    expect(html).toContain('name="twitter:image:alt" content="The &quot;Developer Showcase&quot; card')
    expect(html).not.toContain("/share/site.jpg")
    expect(response.headers.get("etag")).toBeNull()
    expect(response.headers.get("x-frame-options")).toBe("DENY")
  })

  it("goes with the site's picture while the template has none, and escapes what its author wrote", async () => {
    const html = await (await open("new-one")).text()
    expect(html).toContain("<title>Mine &lt;&quot;&amp;&quot;&gt; · WeebProfile</title>")
    expect(html).toContain('property="og:description" content="Texto guardado"')
    expect(html).toContain("/share/site.jpg")
  })

  it("says nothing of a private template, nor of one that does not exist", async () => {
    for (const id of ["private-one", "nothing"]) expect(await (await open(id)).text()).toBe(index)
  })

  it("still opens when the database does not answer, and leaves alone what is not the page", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(await (await open(DRAWN, { env: { DB: undefined } })).text()).toBe(index)
    const same = new Response(null, { status: 304 })
    expect(await open(DRAWN, { page: same })).toBe(same)
  })
})
