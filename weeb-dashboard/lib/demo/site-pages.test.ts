// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest"
import { demoSiteLinks, demoSitePages } from "./site-pages"

beforeEach(() => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }))
})

it("gives each address its own page, asked alone as in a list", async () => {
  const [first, second] = ["https://alpha.dev/", "https://beta.dev/"]
  const alone = { ...(await demoSitePages([{ url: first }])), ...(await demoSitePages([{ url: second }])) }
  expect(alone[first]!.title).not.toBe(alone[second]!.title)
  expect(await demoSitePages([{ url: second }, { url: first }])).toEqual(alone)
})

it("keeps the page of an address through a reload, whatever was asked before it", async () => {
  const typed = ["https://e.dev/", "https://ep.dev/", "https://epsilon.dev/"]
  for (const url of typed) await demoSitePages([{ url }])
  const last = { url: typed[2] }
  const before = await demoSitePages([last])
  vi.resetModules()
  const reloaded = await import("./site-pages")
  expect(await reloaded.demoSitePages([last])).toEqual(before)
})

it("lists the sites of the card for its README, called as the card calls them", async () => {
  const items = [
    { url: "gamma.dev", title: "Typed" },
    { url: "https://delta.dev/", custom_design: "own", custom_svg: "<svg/>", custom_svg_narrow: "<svg/>" },
    { url: "https://gamma.dev/" },
    { url: "https://past-the-maximum.dev" },
  ]
  const config = { sectionConfigs: { websites: { websites_items: items, websites_max: 2 } } }
  const delta = (await demoSitePages(items))["https://delta.dev/"]!.title
  expect(await demoSiteLinks(config)).toEqual([
    { href: "https://gamma.dev/", title: "Typed", layout: "grid" },
    { href: "https://delta.dev/", title: delta, layout: "grid" },
  ])

  const banners = { ...config.sectionConfigs.websites, websites_variant: "banner" }
  expect(await demoSiteLinks({ sectionConfigs: { websites: banners } })).toEqual([
    { href: "https://gamma.dev/", title: "Typed", layout: "drawing" },
    { href: "https://delta.dev/", title: delta, layout: "drawing", variants: ["narrow"] },
  ])
  expect(await demoSiteLinks({ sections: ["websites"] })).toEqual([])
  expect(await demoSiteLinks(undefined)).toEqual([])
})
