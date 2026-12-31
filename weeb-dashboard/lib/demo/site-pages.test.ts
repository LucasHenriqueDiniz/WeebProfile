import { beforeEach, expect, it, vi } from "vitest"
import { demoSitePages } from "./site-pages"

beforeEach(() => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }))
})

it("gives each address its own page, asked alone as in a list", async () => {
  const [first, second] = ["https://alpha.dev/", "https://beta.dev/"]
  const alone = { ...(await demoSitePages([{ url: first }])), ...(await demoSitePages([{ url: second }])) }
  expect(alone[first]!.title).not.toBe(alone[second]!.title)
  expect(await demoSitePages([{ url: second }, { url: first }])).toEqual(alone)
})
