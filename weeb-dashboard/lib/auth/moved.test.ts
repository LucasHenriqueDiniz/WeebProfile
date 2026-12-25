import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { SITE_ORIGIN } from "@/lib/site"
import { MOVED_KEY } from "./moved"

const html = readFileSync(path.resolve(__dirname, "../../index.html"), "utf-8")
const script = html.match(/<script id="address">([\s\S]*?)<\/script>/)![1]!

/** What the script does at an address: where it sends the browser, and what it leaves there. */
function visit(address: string, cookie = "") {
  const { hostname, pathname, search, hash, href } = new URL(address)
  const result = { sentTo: null as string | null, address: href, kept: {} as Record<string, string> }
  const location = { hostname, pathname, search, hash, href, replace: (to: string) => void (result.sentTo = to) }
  const history = { replaceState: (_state: unknown, _title: string, to: string) => void (result.address = to) }
  const sessionStorage = { setItem: (key: string, value: string) => void (result.kept[key] = value) }
  new Function("location", "document", "history", "sessionStorage", script)(
    location,
    { cookie },
    history,
    sessionStorage
  )
  return result
}

const OLD = "https://weebprofile-dashboard.pages.dev"

describe("the old address", () => {
  it("sends the page to the same place of the new one", () => {
    expect(visit(`${OLD}/plugins?q=a#b`).sentTo).toBe(`${SITE_ORIGIN}/plugins?q=a#b`)
    expect(visit(`${OLD}/`, "__client_uat=0; __client_uat_AbC=0").sentTo).toBe(`${SITE_ORIGIN}/`)
  })

  it("tells the new one that the person has an account", () => {
    expect(visit(`${OLD}/login`).sentTo).toBe(`${SITE_ORIGIN}/login?moved`)
    expect(visit(`${OLD}/dashboard`, "a=1; __client_uat_AbC=1766500000").sentTo).toBe(`${SITE_ORIGIN}/dashboard?moved`)
    expect(visit(`${OLD}/dashboard?x=1#y`, "__client_uat=1766500000").sentTo).toBe(
      `${SITE_ORIGIN}/dashboard?x=1&moved#y`
    )
  })
})

describe("the other addresses", () => {
  it("stay where they are: the new one, previews and local dev", () => {
    for (const origin of [SITE_ORIGIN, "https://abc123.weebprofile-dashboard.pages.dev", "http://localhost:3000"]) {
      const visited = visit(`${origin}/dashboard?x=1`, "__client_uat=1766500000")
      expect(visited).toEqual({ sentTo: null, address: `${origin}/dashboard?x=1`, kept: {} })
    }
  })

  it("keep that the person was signed in, and clean the address", () => {
    expect(visit(`${SITE_ORIGIN}/dashboard?moved`)).toMatchObject({
      sentTo: null,
      address: `${SITE_ORIGIN}/dashboard`,
      kept: { [MOVED_KEY]: "1" },
    })
    expect(visit(`${SITE_ORIGIN}/dashboard?x=1&moved#y`).address).toBe(`${SITE_ORIGIN}/dashboard?x=1#y`)
  })
})
