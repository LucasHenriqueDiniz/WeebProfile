import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { loadSitePages, resetSitePages, RETYPE_MS, siteKeys, useSitePagesStore } from "./site-pages-store"

/** The requests under way, in the order they started; each is answered by hand. */
let calls: { sites: Array<Record<string, string>>; answer: () => void; fail: () => void }[]

const state = () => useSitePagesStore.getState()
const status = (url: string) => state().sites[url]?.status
/** The request leaves a moment after it is made, and its answer is read a moment after. */
const settle = () => vi.advanceTimersByTimeAsync(20)

beforeEach(() => {
  vi.useFakeTimers()
  calls = []
  resetSitePages()
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    if (url !== "/api/drawing-values") return Promise.reject(new Error("no network in this test"))
    const body = JSON.parse(String(init!.body))
    expect(body.plugin).toBe("websites")
    const sites = body.config.websites_items as Array<Record<string, string>>
    return new Promise<Response>((resolve) =>
      calls.push({
        sites,
        answer: () =>
          resolve(
            Response.json({
              values: Object.fromEntries(sites.map((site) => [site.url, { title: `Page of ${site.url}` }])),
            })
          ),
        fail: () => resolve(Response.json({ error: "Try again shortly." }, { status: 502 })),
      })
    )
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const urls = (call: number) => calls[call]!.sites.map((site) => site.url)

describe("the pages of the person's sites", () => {
  it("are asked for at once the first time, in one request, without what is not an address", async () => {
    loadSitePages([{ url: "one.dev" }, { url: "two.dev" }, { url: "" }, { url: "localhost" }])
    await settle()
    expect(calls).toHaveLength(1)
    expect(urls(0)).toEqual(["https://one.dev/", "https://two.dev/"])
    expect(status("https://one.dev/")).toBe("loading")
    expect(state().pages).toEqual({})

    calls[0]!.answer()
    await settle()
    expect(status("https://one.dev/")).toBe("ready")
    expect(state().pages).toEqual({
      "https://one.dev/": { title: "Page of https://one.dev/" },
      "https://two.dev/": { title: "Page of https://two.dev/" },
    })
  })

  it("waits for the typing to stop, and asks only for the unknown ones", async () => {
    loadSitePages([{ url: "one.dev" }])
    await settle()
    calls[0]!.answer()
    await settle()
    const pages = state().pages

    loadSitePages([{ url: "one.dev" }, { url: "two.de" }])
    await vi.advanceTimersByTimeAsync(RETYPE_MS - 100)
    loadSitePages([{ url: "one.dev" }, { url: "two.dev" }])
    await vi.advanceTimersByTimeAsync(RETYPE_MS - 100)
    expect(calls).toHaveLength(1)
    // What did not change is the same object, so nothing draws again
    expect(state().pages).toBe(pages)
    await vi.advanceTimersByTimeAsync(200)
    expect(calls).toHaveLength(2)
    expect(urls(1)).toEqual(["https://two.dev/"])
  })

  it("waits for the typing even when the editor opened with no site", async () => {
    loadSitePages([])
    loadSitePages([{ url: "one.dev" }])
    await settle()
    expect(calls).toEqual([])
    await vi.advanceTimersByTimeAsync(RETYPE_MS)
    expect(calls).toHaveLength(1)
  })

  it("does not ask again for one that failed, unless told to", async () => {
    loadSitePages([{ url: "one.dev" }])
    await settle()
    calls[0]!.fail()
    await settle()
    expect(status("https://one.dev/")).toBe("failed")

    loadSitePages([{ url: "one.dev" }])
    await vi.advanceTimersByTimeAsync(RETYPE_MS * 2)
    expect(calls).toHaveLength(1)

    loadSitePages([{ url: "one.dev" }], { again: true })
    await settle()
    expect(calls).toHaveLength(2)
    expect(status("https://one.dev/")).toBe("loading")
  })

  it("keeps an answer for an address changed meanwhile, and asks nothing on the way back", async () => {
    loadSitePages([{ url: "one.dev" }])
    await settle()
    loadSitePages([{ url: "two.dev" }])
    calls[0]!.answer()
    await vi.advanceTimersByTimeAsync(RETYPE_MS)
    expect(calls).toHaveLength(2)
    expect(state().pages).toEqual({})

    loadSitePages([{ url: "one.dev" }])
    expect(state().pages).toEqual({ "https://one.dev/": { title: "Page of https://one.dev/" } })
    await vi.advanceTimersByTimeAsync(RETYPE_MS)
    expect(calls).toHaveLength(2)
  })

  it("does not ask twice for one already on its way", async () => {
    loadSitePages([{ url: "one.dev" }])
    await settle()
    loadSitePages([{ url: "one.dev" }, { url: "two.dev" }])
    await vi.advanceTimersByTimeAsync(RETYPE_MS)
    expect(urls(1)).toEqual(["https://two.dev/"])
  })

  it("sends what decides the picture, never an upload, and no screenshot", async () => {
    const upload = "data:image/png;base64,iVBORw0KGgo="
    loadSitePages([
      { url: "one.dev", image: upload, image_source: "custom", title: "Mine" },
      { url: "two.dev", image: "two.dev/me.png" },
      { url: "three.dev", image_source: "screenshot", image: "https://three.dev/me.png" },
    ])
    await settle()
    expect(calls[0]!.sites).toEqual([
      { url: "https://one.dev/", image_source: "custom" },
      { url: "https://two.dev/", image_source: "custom", image: "https://two.dev/me.png" },
      { url: "https://three.dev/", image_source: "auto" },
    ])
  })

  it("tells apart only what changes an answer", () => {
    const keys = (more: object) => siteKeys([{ url: "one.dev", ...more }])
    expect(keys({ image_source: "screenshot" })).toBe(keys({ image_source: "auto" }))
    expect(keys({ url: "https://one.dev/", title: "Mine" })).toBe(keys({}))
    expect(keys({ image: "https://one.dev/a.png" })).not.toBe(keys({ image: "https://one.dev/b.png" }))
    expect(keys({ image_source: "custom" })).not.toBe(keys({}))
  })
})
