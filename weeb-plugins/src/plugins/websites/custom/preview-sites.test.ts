import { beforeEach, describe, expect, it, vi } from "vitest"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { PluginManager } from "../../manager"
import { fetchWebsitesData } from "../services/fetchData"
import type { SitePage, WebsiteEntry } from "../types"
import { drawSites } from "./draw"

vi.mock("../services/site-meta", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/site-meta")>()),
  fetchSiteMeta: vi.fn(),
}))
vi.mock("../../../utils/image-to-base64", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../utils/image-to-base64")>()),
  urlToDataUriDirect: vi.fn(),
}))

const { fetchSiteMeta } = await import("../services/site-meta")
const { urlToDataUriDirect } = await import("../../../utils/image-to-base64")

const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
const PICTURE = `data:image/png;base64,${PIXEL}`
/** Another raster, told apart from the page's by its type. */
const UPLOADED = "data:image/jpeg;base64,/9j/4AAQSkZJRg=="

/** A drawing that writes all a site has. */
const SHOW = `<svg viewBox="0 0 200 40"><text>[{{title}}|{{description}}|{{color}}]</text><image href="{{image}}" width="10" height="10"/><image href="{{icon}}" width="10" height="10"/></svg>`

const item = (url: string, more: Record<string, unknown> = {}) => ({
  url,
  custom_design: "own",
  custom_svg: SHOW,
  ...more,
})

const sample: WebsiteEntry[] = [
  {
    url: "https://sample.dev/",
    domain: "sample.dev",
    title: "A sample site",
    description: null,
    thumbnail: null,
    favicon: null,
  },
]

const page: SitePage = {
  title: "The page's title",
  description: "What the page says",
  color: "#112233",
  icon: PICTURE,
  image: PICTURE,
}

const plugin = PluginManager.getInstance().get("websites")!
const config = (items: unknown[], options: Record<string, unknown> = {}) =>
  ({ enabled: true, sections: ["websites"], websites_variant: "pill", websites_items: items, ...options }) as never
const data = () => ({ websites: sample }) as never

const written = (svg: string) => /\[(.*?)\]/.exec(svg.replaceAll("&#x27;", "'"))?.[1]
const texts = (drawn: ReturnType<typeof drawSites>) => drawn.map((each) => written(each.drawing.svg))

describe("the person's sites in the editor", () => {
  it("are drawn instead of the sample's, with what each page says", () => {
    const drawn = drawSites(
      config([item("one.dev"), item("https://two.dev")], { previewSites: { "https://one.dev/": page } }),
      data(),
      "half"
    )
    expect(drawn.map((each) => each.site.url)).toEqual(["https://one.dev/", "https://two.dev/"])
    expect(texts(drawn)).toEqual([
      "The page's title|What the page says|#112233",
      expect.stringMatching(/^two\.dev\|\|#/),
    ])
    expect(drawn[0]!.drawing.svg.split(PICTURE)).toHaveLength(3)
    expect(drawn[1]!.drawing.svg).not.toContain("data:image")
  })

  it("write what the person typed over what the page says", () => {
    const [drawn] = drawSites(
      config([item("one.dev", { title: "Mine", description: "My words" })], {
        previewSites: { "https://one.dev/": page },
      }),
      data(),
      "half"
    )
    expect(written(drawn!.drawing.svg)).toBe("Mine|My words|#112233")
  })

  it("show the uploaded picture when the site asks for its own, else the page's", () => {
    const pictureOf = (more: Record<string, unknown>) =>
      drawSites(config([item("one.dev", more)], { previewSites: { "https://one.dev/": page } }), data(), "half")[0]!
        .site.thumbnail
    expect(pictureOf({ image: UPLOADED, image_source: "custom" })).toBe(UPLOADED)
    // Saved before the option: an image of its own is the one
    expect(pictureOf({ image: UPLOADED })).toBe(UPLOADED)
    expect(pictureOf({ image: UPLOADED, image_source: "auto" })).toBe(PICTURE)
    expect(pictureOf({ image: UPLOADED, image_source: "screenshot" })).toBe(PICTURE)
    // An address of its own: what was fetched of it is the page's picture here
    expect(pictureOf({ image: "https://one.dev/me.png", image_source: "custom" })).toBe(PICTURE)
  })

  it("show without autofill only the picture the card will have", () => {
    const pictureOf = (more: Record<string, unknown>) =>
      drawSites(
        config([item("one.dev", more)], { previewSites: { "https://one.dev/": page }, websites_autofill: false }),
        data(),
        "half"
      )[0]!.site.thumbnail
    // Its own image was picked and none given: the card has nothing
    expect(pictureOf({ image_source: "custom" })).toBeNull()
    expect(pictureOf({ image_source: "custom", image: "not an address" })).toBeNull()
    expect(pictureOf({})).toBeNull()
    expect(pictureOf({ image_source: "screenshot" })).toBe(PICTURE)
    expect(pictureOf({ image_source: "custom", image: "https://one.dev/me.png" })).toBe(PICTURE)
    expect(pictureOf({ image_source: "custom", image: UPLOADED })).toBe(UPLOADED)
  })

  it("follow the card's switches", () => {
    const [drawn] = drawSites(
      config([item("one.dev", { image: UPLOADED, image_source: "custom" })], {
        previewSites: { "https://one.dev/": page },
        websites_show_description: false,
        websites_show_thumbnail: false,
      }),
      data(),
      "half"
    )
    expect(drawn!.site).toMatchObject({ description: null, thumbnail: null, icon: PICTURE })

    const many = Array.from({ length: 14 }, (_, at) => item(`s${at}.dev`))
    expect(drawSites(config(many, { previewSites: {} }), data(), "half")).toHaveLength(6)
    expect(drawSites(config(many, { previewSites: {}, websites_max: 40 }), data(), "half")).toHaveLength(12)

    const [unread] = drawSites(
      config([item("one.dev")], { previewSites: { "https://one.dev/": page }, websites_autofill: false }),
      data(),
      "half"
    )
    expect(unread!.site).toMatchObject({ title: "one.dev", description: null, color: null, thumbnail: null })
  })

  it("has render, height and tiles agree", () => {
    const card = config([item("one.dev"), item("two.dev"), item("three.dev")], {
      size: "half",
      websites_hide_title: true,
      previewSites: {},
    })
    // Two of 200 do not share a row of 415 with a third
    expect(plugin.calculateHeight!(card, data(), "half")).toBe(40 + 8 + 40)
    expect(plugin.tiles!(card, data()).map((tile) => tile.href)).toEqual([
      "https://one.dev/",
      "https://two.dev/",
      "https://three.dev/",
    ])
    const html = renderToStaticMarkup(plugin.render!(card, data()) as React.ReactElement)
    expect(html.match(/<svg/g)).toHaveLength(3)
    expect(html).not.toContain("sample")
  })

  it("counts the person's sites in the terminal's command", () => {
    const card = config([item("one.dev"), item("two.dev"), item("three.dev")], {
      style: "terminal",
      size: "full",
      previewSites: {},
    })
    // The sample has one site
    expect(renderToStaticMarkup(plugin.render!(card, data()) as React.ReactElement)).toContain("--max=3")
  })

  it("draws again for another typed title or picture, and not for the same config", () => {
    const previewSites = {}
    const draw = (title: string, image = UPLOADED) =>
      drawSites(config([item("one.dev", { title, image })], { previewSites }), data(), "half")
    const first = draw("Mine")
    expect(draw("Mine")).toBe(first)
    expect(texts(draw("Yours"))).toEqual([expect.stringMatching(/^Yours\|/)])
    expect(draw("Yours", PICTURE)[0]!.site.thumbnail).toBe(PICTURE)
    // Another answer is another object
    const answered = drawSites(
      config([item("one.dev")], { previewSites: { "https://one.dev/": page } }),
      data(),
      "half"
    )
    expect(texts(answered)).toEqual([expect.stringMatching(/^The page/)])
  })

  it("leaves the sample when there is no address yet, and without previewSites", () => {
    for (const card of [
      config([], { previewSites: {} }),
      config([item(""), item("localhost")], { previewSites: {} }),
      config([item("one.dev")]),
    ]) {
      expect(drawSites(card, data(), "half").map((each) => each.site.url)).toEqual(["https://sample.dev/"])
    }
  })
})

describe("what the editor asks of the pages", () => {
  beforeEach(() => {
    vi.mocked(fetchSiteMeta)
      .mockReset()
      .mockImplementation(async (url) => {
        if (url.includes("down"))
          return { finalUrl: url, title: null, description: null, imageUrl: null, iconUrl: null, themeColor: null }
        return {
          finalUrl: url,
          title: "The page's title",
          description: "What the page says",
          imageUrl: "https://one.dev/og.png",
          iconUrl: "https://one.dev/icon.png",
          themeColor: "#112233",
        }
      })
    vi.mocked(urlToDataUriDirect)
      .mockReset()
      .mockImplementation(async (url) => {
        if (url.includes("down")) throw new Error("no such host")
        return { dataUri: PICTURE, mimeType: "image/png", byteLength: 70 } as never
      })
  })

  const ask = async (card: never) => {
    const items = plugin.customItems!
    const asked = items.fetchConfig(card)
    return items.values(asked, (await fetchWebsitesData(asked as never)) as never)
  }

  it("brings everything a drawing can write, whatever the card shows", async () => {
    const values = await ask(
      config([{ url: "one.dev", title: "Mine", description: "My words" }, { url: "https://down.dev" }], {
        websites_variant: "grid",
        websites_max: 1,
        websites_autofill: false,
        websites_show_description: false,
        websites_show_thumbnail: false,
      })
    )
    expect(values).toEqual({
      "https://one.dev/": {
        title: "The page's title",
        description: "What the page says",
        icon: PICTURE,
        image: PICTURE,
        color: "#112233",
      },
      // A page that does not answer: the domain, and nothing made up
      "https://down.dev/": { title: "down.dev" },
    })
  })

  it("asks for at most 12 sites, whose options it reads under nonEssential too", async () => {
    const items = Array.from({ length: 14 }, (_, at) => ({ url: `s${at}.dev` }))
    const values = await ask({
      enabled: true,
      sections: [],
      nonEssential: { websites_items: items, websites_max: 2 },
    } as never)
    expect(Object.keys(values)).toHaveLength(12)
  })

  it("takes no screenshot, and leaves the person's own drawing alone", async () => {
    const asked = plugin.customItems!.fetchConfig(
      config([{ url: "one.dev", image_source: "screenshot", custom_design: "own", custom_svg: "not a drawing" }])
    ) as unknown as { websites_items: Array<Record<string, unknown>> }
    expect(asked.websites_items[0]).toMatchObject({ image_source: "auto" })
    expect(asked.websites_items[0]!.custom_svg).not.toBe("not a drawing")
  })
})
