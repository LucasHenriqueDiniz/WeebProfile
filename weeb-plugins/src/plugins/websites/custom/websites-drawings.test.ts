import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { PluginManager } from "../../manager"
import { getFontsForCard } from "../../../fonts/registry"
import { drawCustom, drawingFields, ink } from "../../shared/custom"
import { fetchWebsitesData } from "../services/fetchData"
import { themeColor } from "../services/site-meta"
import type { WebsiteEntry, WebsitesConfig } from "../types"
import { drawingRows, drawSites } from "./draw"
import { websitesDrawings } from "./index"
import { textLines } from "./variables"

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

const page = {
  finalUrl: "",
  title: "The page's title",
  description: "What the page says about itself",
  imageUrl: "https://my-site.dev/og.png",
  iconUrl: "https://my-site.dev/icon.png",
  themeColor: "#112233",
}

const everything: WebsiteEntry = {
  url: "https://my-site.dev/",
  domain: "my-site.dev",
  title: "my portfolio of small experiments",
  description: "Personal site, side projects and a bit of writing about the things that kept me up at night",
  thumbnail: PICTURE,
  favicon: null,
  icon: PICTURE,
  color: "#ffd45c",
}

const nothing: WebsiteEntry = {
  url: "https://my-site.dev/",
  domain: "my-site.dev",
  title: "my-site.dev",
  description: null,
  thumbnail: null,
  favicon: null,
}

const DESIGNS = [...websitesDrawings.designs.banner, ...websitesDrawings.designs.pill]

const box = (width: number, height = 46, more = "") => `<svg viewBox="0 0 ${width} ${height}">${more}</svg>`
const own = (width: number, more: Record<string, unknown> = {}) => ({
  url: `https://w${width}.dev`,
  custom_design: "own",
  custom_svg: box(width),
  ...more,
})

const entry = (url: string, more: Partial<WebsiteEntry> = {}): WebsiteEntry => {
  const domain = new URL(url).hostname
  return { ...nothing, url: new URL(url).toString(), domain, title: domain, ...more }
}

const plugin = PluginManager.getInstance().get("websites")!
const cardConfig = (items: unknown[], options: Record<string, unknown> = {}) =>
  ({ enabled: true, sections: ["websites"], websites_variant: "pill", websites_items: items, ...options }) as never
const dataOf = (...sites: WebsiteEntry[]) => ({ websites: sites }) as never

describe("the values of a site", () => {
  it("are all there when the site has everything", () => {
    expect(websitesDrawings.values(everything)).toEqual({
      title: everything.title,
      description: everything.description,
      domain: "my-site.dev",
      url: "https://my-site.dev/",
      icon: PICTURE,
      image: PICTURE,
      color: "#ffd45c",
      ink: "#14171f",
      letter: undefined,
      title_lines: [{ text: "my portfolio of" }, { text: "small…" }],
      title_rows: 2,
      description_lines: expect.any(Array),
      description_rows: 3,
    })
  })

  it("have a color and a letter when the site has nothing", () => {
    const values = websitesDrawings.values(nothing)
    expect(values).toMatchObject({
      description: undefined,
      icon: undefined,
      image: undefined,
      letter: "M",
      title_lines: [{ text: "my-site.dev" }],
      title_rows: 1,
      description_lines: [],
      description_rows: 0,
    })
    expect(values.color).toMatch(/^#[0-9a-f]{6}$/)
    expect(values.ink).toBe(ink(values.color))
  })

  it("give a domain the same color every time, out of eight", () => {
    const colorOf = (domain: string) => websitesDrawings.values({ ...nothing, domain }).color
    const colors = new Set(Array.from({ length: 200 }, (_, i) => colorOf(`site-${i}.dev`)))
    expect(colors.size).toBe(8)
    expect(colorOf("a.dev")).toBe(colorOf("a.dev"))
  })

  // The sample data of the card has SVG pictures, which no drawing takes
  it("leave out a picture a drawing would not show", () => {
    const svg = "data:image/svg+xml;base64,PHN2Zy8+"
    expect(websitesDrawings.values({ ...nothing, favicon: svg, thumbnail: svg })).toMatchObject({
      icon: undefined,
      image: undefined,
      letter: "M",
    })
    expect(websitesDrawings.values({ ...nothing, favicon: PICTURE })).toMatchObject({ icon: PICTURE })
  })
})

describe("a text broken into lines", () => {
  const lines = (text: string, length: number, most: number) => textLines(text, length, most).map((line) => line.text)

  it.each([
    ["", 16, 2, []],
    ["   ", 16, 2, []],
    ["Short", 16, 2, ["Short"]],
    ["sixteen letters!", 16, 2, ["sixteen letters!"]],
    ["sixteen letters! more", 16, 2, ["sixteen letters!", "more"]],
    ["one two three four five six seven", 8, 3, ["one two", "three", "four…"]],
    ["one two three four", 8, 2, ["one two", "three…"]],
    ["abcdefghijklmnop", 8, 2, ["abcdefg…"]],
    ["abcdefghijklmnop and", 8, 2, ["abcdefg…", "and"]],
    ["ab cdefghij", 8, 1, ["ab…"]],
    ["12345678 9", 8, 1, ["1234567…"]],
    ["😀😀😀😀😀 ok", 4, 2, ["😀😀😀…", "ok"]],
  ])("%j in %d letters and %d lines", (text, length, most, expected) => {
    expect(lines(text, length, most)).toEqual(expected)
  })
})

describe("the theme color of a page", () => {
  const meta = (content: string, more = "") => `<meta name="theme-color" content="${content}"${more}>`

  it.each([
    ["#123", "#112233"],
    ["#1234", "#112233"],
    ["#A1B2C3", "#a1b2c3"],
    ["#a1b2c344", "#a1b2c3"],
    ["rgb(1, 2, 3)", "#010203"],
    ["rgba(1 2 3 / 50%)", "#010203"],
    ["RGB(100%, 0%, 0%)", "#ff0000"],
    ["rgb(300, -4, 0)", "#ff0000"],
  ])("is read from %s", (content, expected) => {
    expect(themeColor(meta(content))).toBe(expected)
  })

  it.each(["red", "#12", "hsl(1 2% 3%)", "rgb(1,2)", "#fff", "#fafafa", "var(--x)", ""])(
    "is none for %j",
    (content) => {
      expect(themeColor(meta(content))).toBeNull()
    }
  )

  it("is the one of every screen before the one of some", () => {
    const some = meta("#111111", ' media="(prefers-color-scheme: dark)"')
    expect(themeColor(some + meta("#222222"))).toBe("#222222")
    expect(themeColor(meta("#ffffff") + some)).toBe("#111111")
    expect(themeColor("<meta name='viewport' content='#000'>")).toBeNull()
  })
})

describe("the designs of a site", () => {
  it("are five, each with a name and a setting of color", () => {
    expect(websitesDrawings.designs.banner.map((each) => each.id)).toEqual(["window", "shop", "balloon"])
    expect(websitesDrawings.designs.pill.map((each) => each.id)).toEqual(["button", "arrow"])
    for (const design of DESIGNS) expect(drawingFields(design.half).map((field) => field.name)).toContain("color")
  })

  it.each(DESIGNS)("$id draws a site with everything and one with nothing", (design) => {
    for (const site of [everything, nothing]) {
      const drawing = drawCustom({ text: design.half, values: websitesDrawings.values(site), scope: "c_x" })
      expect(drawing.removed).toEqual([])
      expect(drawing.svg).not.toContain("{{")
      expect(drawing.svg).not.toContain("NaN")
    }
    const full = drawCustom({ text: design.half, values: websitesDrawings.values(everything), scope: "c_x" })
    expect(full.missing).toEqual(["letter"])
  })

  it("are chosen by id, of either style, and else the first of the card's", () => {
    const chosen = (item: Record<string, unknown>, variant = "pill") =>
      drawSites(
        cardConfig([{ url: "https://a.dev", ...item }], { websites_variant: variant }),
        dataOf(entry("https://a.dev")),
        "half"
      )[0]!.drawing.width
    expect(chosen({}, "banner")).toBe(415)
    expect(chosen({ custom_design: "shop" })).toBe(415)
    expect(chosen({ custom_design: "button" }, "banner")).toBeLessThan(415)
    expect(chosen({ custom_design: "nope" }, "banner")).toBe(415)
    expect(chosen({ custom_design: "own", custom_svg: box(70) })).toBe(70)
    expect(chosen({ custom_design: "own", custom_svg: "  " }, "banner")).toBe(415)
    // A drawing left in the card by someone who went back to a ready design
    expect(chosen({ custom_design: "window", custom_svg: box(70) })).toBe(415)
  })
})

describe("the rows of drawings", () => {
  const rows = (width: number, ...sizes: Array<[number, number]>) => {
    const found = drawingRows(
      sizes.map(([w, h]) => ({ width: w, height: h })),
      width
    )
    return { rows: found.rows.map((row) => row.drawings.map((each) => each.width)), height: found.height }
  }

  it("takes the next one while it fits, 8px apart", () => {
    expect(rows(415, [200, 40], [207, 46], [10, 10])).toEqual({ rows: [[200, 207], [10]], height: 64 })
    expect(rows(415, [200, 40], [208, 46])).toEqual({ rows: [[200], [208]], height: 94 })
    expect(rows(415, [415, 182], [415, 182])).toEqual({ rows: [[415], [415]], height: 372 })
    expect(rows(415)).toEqual({ rows: [], height: 0 })
  })
})

describe("the card of drawings of sites", () => {
  const items = [own(200), own(150), own(100), own(900)]
  const sites = items.map((item) => entry(item.url))

  it.each([
    // The 900 wide one is 830 by its nature, and 415 in a half card: 42 and 21 high
    ["half", "default", false, 50 + 46 * 2 + 21 + 8 * 2],
    ["half", "default", true, 46 * 2 + 21 + 16],
    ["full", "default", false, 50 + 46 + 42 + 8],
    ["half", "terminal", false, 32 + 46 * 2 + 21 + 16],
  ])("is as tall as its rows: %s %s, title hidden %s", (size, style, hidden, expected) => {
    const config = cardConfig(items, { size, style, websites_hide_title: hidden })
    expect(plugin.calculateHeight(config, dataOf(...sites), size as "half")).toBe(expected)
  })

  it("draws each at its own size, or shrunk to the card's width", () => {
    const html = renderToStaticMarkup(
      React.createElement(React.Fragment, null, plugin.render(cardConfig(items, { size: "half" }), dataOf(...sites)))
    )
    expect(
      [...html.matchAll(/<svg xmlns="[^"]*" class="(c_websites_\d+)" width="(\d+)"/g)].map((m) => [m[1], m[2]])
    ).toEqual([
      ["c_websites_0", "200"],
      ["c_websites_1", "150"],
      ["c_websites_2", "100"],
      ["c_websites_3", "415"],
    ])
    expect(html).toContain("isolation:isolate")
    expect(html).toContain("Websites")
  })

  it("gives the drawings the card's colors in the terminal", () => {
    const banners = (style: string) =>
      renderToStaticMarkup(
        React.createElement(React.Fragment, null, plugin.render(cardConfig(items, { style }), dataOf(...sites)))
      )
    expect(banners("terminal")).toContain("--default-color-highlight:var(--terminal-color-highlight)")
    expect(banners("default")).not.toContain("--default-color-highlight:")
  })

  it("keeps the command line on top in the terminal", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        plugin.render(cardConfig(items, { size: "half", style: "terminal" }), dataOf(...sites))
      )
    )
    expect(html.indexOf("$")).toBeLessThan(html.indexOf("c_websites_0"))
  })

  it("gives each site a tile of its own drawing, at its natural size", () => {
    const config = cardConfig([own(900), own(200, { custom_svg_narrow: box(90, 30) }), { url: "https://a.dev" }])
    const tiles = plugin.tiles!(
      config,
      dataOf(entry("https://w900.dev"), entry("https://w200.dev"), entry("https://a.dev"))
    )
    expect(tiles.map((tile) => [tile.href, tile.title, tile.layout])).toEqual([
      ["https://w900.dev/", "w900.dev", "drawing"],
      ["https://w200.dev/", "w200.dev", "drawing"],
      ["https://a.dev/", "a.dev", "drawing"],
    ])
    const sizes = tiles.map((tile) => tile.layout === "drawing" && [tile.drawing.width, tile.narrow?.().width])
    expect(sizes[0]).toEqual([830, undefined])
    expect(sizes[1]).toEqual([200, 90])
    expect(tiles[1]!.layout === "drawing" && tiles[1]!.narrow!().svg).toContain('class="c_websites_1_narrow"')
  })

  it("has no tile for a site that cannot be linked", () => {
    const config = cardConfig([])
    expect(plugin.tiles!(config, dataOf({ ...nothing, url: "javascript:alert(1)" }))).toEqual([])
  })

  it.each(["render", "tiles", "height"])("fails with the site's name from %s", (way) => {
    const items = [own(100), own(200, { custom_svg: '<svg viewBox="0 0 1 1">\n<g>\n{{1 +}}</g></svg>' })]
    const config = cardConfig(items)
    const data = dataOf(entry("https://w100.dev"), entry("https://w200.dev"))
    const run = {
      render: () => renderToStaticMarkup(React.createElement(React.Fragment, null, plugin.render(config, data))),
      tiles: () => plugin.tiles!(config, data),
      height: () => plugin.calculateHeight(config, data, "half"),
    }[way]!
    expect(run).toThrow("w200.dev: Custom drawing, line 3: cannot read {{1 +}}")
  })

  it("is drawn whole with a phone version that cannot be, which fails only when asked for", () => {
    const rings = '{{$many "Rings" = 5}}{{#repeat $many}}{{#repeat $many}}<circle r="1"/>{{/repeat}}{{/repeat}}'
    const config = cardConfig([own(100, { custom_svg_narrow: box(90, 30, rings), custom_fields: { many: 50 } })])
    const data = dataOf(entry("https://w100.dev"))
    expect(plugin.calculateHeight(config, data, "half")).toBeGreaterThan(0)
    expect(renderToStaticMarkup(React.createElement(React.Fragment, null, plugin.render(config, data)))).toContain(
      "c_websites_0"
    )
    const [tile] = plugin.tiles!(config, data)
    expect(tile!.layout === "drawing" && tile!.drawing.width).toBe(100)
    expect(() => tile!.layout === "drawing" && tile!.narrow!()).toThrow("w100.dev: Custom drawing, line 1: ")
  })

  it("needs Poppins in a terminal card", () => {
    const fonts = (variant: string) =>
      getFontsForCard("terminal", {
        websites: {
          enabled: true,
          sections: ["websites"],
          sectionConfigs: { websites: { websites_variant: variant } },
        },
      } as never)
    expect(fonts("pill")).toContain("poppins-600")
    expect(fonts("banner")).toContain("poppins-600")
    expect(fonts("grid")).not.toContain("poppins-600")
  })
})

describe("what is fetched for a site", () => {
  beforeEach(() => {
    vi.mocked(fetchSiteMeta).mockResolvedValue({ ...page })
    vi.mocked(urlToDataUriDirect).mockImplementation(async () => ({ dataUri: PICTURE }) as never)
  })
  afterEach(() => vi.clearAllMocks())

  const fetched = async (item: Record<string, unknown>, options: Record<string, unknown> = {}) => {
    vi.clearAllMocks()
    const data = await fetchWebsitesData({
      enabled: true,
      sections: ["websites"],
      websites_variant: "pill",
      websites_items: [{ url: "https://my-site.dev", ...item }],
      ...options,
    } as unknown as WebsitesConfig)
    return {
      site: data.websites[0]!,
      pages: vi.mocked(fetchSiteMeta).mock.calls.length,
      images: vi.mocked(urlToDataUriDirect).mock.calls.map(([url]) => url),
    }
  }
  const drawing = (body: string) => ({ custom_design: "own", custom_svg: box(100, 46, body) })

  it("is nothing for a drawing that reads nothing of the site", async () => {
    const found = await fetched(drawing("<text>{{domain}} {{url}}</text>"))
    expect([found.pages, found.images]).toEqual([0, []])
  })

  it.each([
    ["{{title}}", 1, []],
    ["{{#title_lines}}{{text}}{{/title_lines}}", 1, []],
    ["{{description}}", 1, []],
    ['<rect fill="{{color}}"/>', 1, []],
    ['<rect fill="{{ink}}"/>', 1, []],
    ['<image href="{{image}}"/>', 1, [page.imageUrl]],
    ['<image href="{{icon}}"/>', 1, [page.iconUrl]],
  ])("is what %s reads", async (body, pages, images) => {
    const found = await fetched(drawing(body))
    expect([found.pages, found.images]).toEqual([pages, images])
  })

  it("is not the page when the person typed what is read", async () => {
    const typed = { title: "Typed", description: "Also typed", ...drawing("{{title}} {{description}}") }
    const found = await fetched(typed)
    expect([found.pages, found.images, found.site.title]).toEqual([0, [], "Typed"])
  })

  it("is the icon for a drawing that only writes the letter in its place", async () => {
    const found = await fetched({ title: "Typed", ...drawing("<text>{{letter}}</text>") })
    expect([found.pages, found.images, found.site.icon]).toEqual([1, [page.iconUrl], PICTURE])
  })

  it("is not what the person's own color and picture replace", async () => {
    const found = await fetched({
      custom_design: "own",
      custom_svg: box(100, 46, '{{$c = @color}}{{$p = @image}}<image href="{{$p}}" fill="{{$c}}"/>'),
      custom_fields: { c: "#000", p: PICTURE },
    })
    expect([found.pages, found.images]).toEqual([0, []])
  })

  it("is what the narrow drawing reads too", async () => {
    const found = await fetched({
      ...drawing("{{domain}}"),
      custom_svg_narrow: box(50, 46, '<image href="{{icon}}"/>'),
    })
    expect(found.images).toEqual([page.iconUrl])
  })

  it("is the favicon at 128 where the page has no icon", async () => {
    vi.mocked(fetchSiteMeta).mockResolvedValue({ ...page, iconUrl: null })
    const found = await fetched(drawing('<image href="{{icon}}"/>'))
    expect(found.images).toEqual(["https://www.google.com/s2/favicons?domain=my-site.dev&sz=128"])
    expect(found.site.icon).toBe(PICTURE)
  })

  it("is the page's color, its picture and its icon for a banner", async () => {
    const found = await fetched({}, { websites_variant: "banner" })
    expect(found.site).toMatchObject({ color: "#112233", thumbnail: PICTURE, icon: PICTURE, title: page.title })
    expect(found.pages).toBe(1)
    expect(found.images).toEqual([page.imageUrl, page.iconUrl])
  })

  // The design draws the icon in its place: a picture made of it would be the icon, stretched
  it("never gives the icon as the picture", async () => {
    vi.mocked(fetchSiteMeta).mockResolvedValue({ ...page, imageUrl: null })
    const found = await fetched(drawing('<image href="{{image}}"/>'))
    expect([found.images, found.site.thumbnail]).toEqual([[], null])
  })

  it("is the person's own picture without reading the page for it", async () => {
    const uploaded = await fetched({ ...drawing('<image href="{{image}}"/>'), image: PICTURE, image_source: "custom" })
    expect([uploaded.pages, uploaded.images, uploaded.site.thumbnail]).toEqual([0, [], PICTURE])
    const address = await fetched({ ...drawing('<image href="{{image}}"/>'), image: "https://my-site.dev/me.png" })
    expect([address.pages, address.images]).toEqual([0, ["https://my-site.dev/me.png"]])
  })

  it("follows the options that hide the picture and the description", async () => {
    const found = await fetched(drawing('{{description}}<image href="{{image}}"/>'), {
      websites_show_thumbnail: false,
      websites_show_description: false,
    })
    expect([found.pages, found.images, found.site.description]).toEqual([0, [], null])
  })

  it("asks for no page with the autofill off", async () => {
    const found = await fetched({}, { websites_variant: "banner", websites_autofill: false })
    expect(found.pages).toBe(0)
    expect(found.images).toEqual(["https://www.google.com/s2/favicons?domain=my-site.dev&sz=128"])
  })

  it.each(["grid", "list", "featured"])("is what it was in the %s style", async (websites_variant) => {
    const found = await fetched(drawing("{{domain}}"), { websites_variant })
    expect(found.pages).toBe(1)
    expect(found.images).toEqual([page.imageUrl, "https://www.google.com/s2/favicons?domain=my-site.dev&sz=64"])
    expect(Object.keys(found.site)).toEqual(["url", "domain", "title", "description", "thumbnail", "favicon"])
  })

  it("fails for a drawing that cannot be read, before any request, with the site's name", async () => {
    await expect(fetched(drawing("\n{{1 +}}"))).rejects.toThrow("my-site.dev: Custom drawing, line 2")
    expect(fetchSiteMeta).not.toHaveBeenCalled()
  })
})
