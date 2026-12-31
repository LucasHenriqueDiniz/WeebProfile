import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { drawCustom } from "@weeb/weeb-plugins/custom"
import { PluginManager } from "@weeb/weeb-plugins/plugins"
import type { SvgConfig, SvgGenerationResult } from "../types/index.js"
import { drawingFile } from "./drawing-file"
import { generateSvg } from "./svg-generator"

/** Drawings as files of their own: a card made only of drawings, its phone version and the tiles. */

const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async () => new Response(Buffer.from(PIXEL, "base64"), { headers: { "content-type": "image/png" } })
  )
})
afterEach(() => vi.restoreAllMocks())

const drawing = (body: string, width = 100, height = 40, scope = "c_x") =>
  drawCustom({ text: `<svg viewBox="0 0 ${width} ${height}">${body}</svg>`, values: {}, scope })

const config = (more: Partial<SvgConfig> = {}): SvgConfig => ({ style: "default", size: "half", plugins: {}, ...more })

const weightsIn = (svg: string) =>
  [...svg.matchAll(/@font-face\s*\{[^}]*font-weight:\s*(\d+)/g)].map((match) => Number(match[1]))

describe("a file of drawings", () => {
  it("is a plain SVG of the drawing's size, with no card around it", async () => {
    const one = drawing("<rect/>")
    const svg = await drawingFile([one], config())
    expect(svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40" viewBox="0 0 100 40" ' +
        'style="font-family: Poppins, sans-serif; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale">' +
        `${one.svg}</svg>`
    )
  })

  it("stacks drawings, each cut to its own box", async () => {
    const one = drawing("<rect/>", 100, 40)
    const two = drawing("<circle/>", 80, 30, "c_y")
    const svg = await drawingFile([one, two], config())
    expect(svg).toMatch(/^<svg [^>]*width="100" height="70" viewBox="0 0 100 70"/)
    expect(svg).toContain(`<svg y="0" width="100" height="40">${one.svg}</svg>`)
    expect(svg).toContain(`<svg y="40" width="80" height="30">${two.svg}</svg>`)
    expect(svg).not.toMatch(/foreignObject|svg-main/)
  })

  it("carries only the weights its texts use", async () => {
    const bold = drawing('<text font-weight="700">a</text>')
    const thin = drawing("<text>a</text>", 100, 40, "c_y")
    expect(weightsIn(await drawingFile([bold], config()))).toEqual([700])
    expect(weightsIn(await drawingFile([bold, thin], config()))).toEqual([400, 700])
    expect(await drawingFile([drawing("<rect/>")], config())).not.toContain("@font-face")
  })

  const themed = () => drawing('<rect fill="var(--default-color-highlight)" stroke="currentColor"/>')

  it("has the theme's colors only for a drawing that reads them", async () => {
    expect(await drawingFile([drawing("<rect/>")], config({ defaultTheme: "purple" }))).not.toContain(
      "--default-color-"
    )
    const svg = await drawingFile([themed()], config({ defaultTheme: "purple" }))
    expect(svg).toMatch(/:root \{[^}]*--default-color-highlight: #[0-9a-fA-F]+;/)
    expect(svg).toContain("@media (prefers-color-scheme: dark) { :where(:root)")
  })

  it("takes the colors of a custom theme, and the accent as the card does", async () => {
    const svg = await drawingFile(
      [themed()],
      config({
        defaultTheme: "custom",
        primaryColor: "#123456",
        customThemeColors: { "--default-color-highlight": "#abcdef" },
      })
    )
    expect(svg).toContain("--default-color-highlight: #abcdef;")
    expect(svg).not.toContain("#123456")
  })

  it("switches with the page in auto mode", async () => {
    const svg = await drawingFile([themed()], config({ colorMode: "auto" }))
    expect(svg).toMatch(
      /:root \{[^}]*--default-color-highlight[^}]*\}\s*@media \(prefers-color-scheme: dark\) \{ :root/
    )
  })

  it("has the terminal's colors and text color in a terminal card", async () => {
    const svg = await drawingFile([themed()], config({ style: "terminal", terminalTheme: "dracula" }))
    expect(svg).toContain("--default-color-highlight: var(--terminal-color-highlight);")
    expect(svg).toMatch(/--terminal-color-highlight: #[0-9a-fA-F]+;/)
    expect(svg).toContain("color: var(--terminal-color-default)")
  })

  it("is written as every SVG the generator answers", async () => {
    const one = { ...drawing("<rect/>"), svg: "<svg>\u0002&#2;</svg>" }
    expect(await drawingFile([one], config())).toContain("<svg></svg></svg>")
  })
})

const svg = (width: number, height: number, body = "") => `<svg viewBox="0 0 ${width} ${height}">${body}</svg>`

/** Too many of them past `many` = 44. */
const RINGS = '{{$many "Rings" = 5}}{{#repeat $many}}{{#repeat $many}}<circle r="1"/>{{/repeat}}{{/repeat}}'

const custom = (options: Record<string, unknown> = {}, sections = ["custom"]) => ({
  enabled: true,
  username: "preview",
  sections,
  sectionConfigs: { custom: options },
})

const own = (narrow?: string) =>
  custom({ custom_design: "own", custom_svg: svg(415, 100, "<rect/>"), custom_svg_narrow: narrow })

const card = (plugins: Record<string, unknown>, more: Partial<SvgConfig> = {}) =>
  generateSvg({
    style: "default",
    size: "full",
    dev: true,
    tiles: true,
    pluginsOrder: Object.keys(plugins),
    plugins: plugins as never,
    ...more,
  }) as Promise<SvgGenerationResult & { _debug: { pluginsErrors: Record<string, string> } }>

const isFile = (result: { svg: string }) => !result.svg.includes("foreignObject")

describe("a card of drawings only", () => {
  it("is a file of them in the card's order, of the card's size", async () => {
    const result = await card(
      { steam: custom(), github: custom({ custom_design: "city" }) },
      { pluginsOrder: ["github", "steam"] }
    )
    expect(isFile(result)).toBe(true)
    expect(result.svg).toMatch(new RegExp(`^<svg [^>]*width="830" height="${result.height}"`))
    expect(result.svg.indexOf('class="c_github')).toBeLessThan(result.svg.indexOf('class="c_steam'))
    const asCard = await card({ steam: custom(), github: custom({ custom_design: "city" }) }, { customCss: "rect{}" })
    expect([asCard.width, asCard.height]).toEqual([result.width, result.height])
  })

  it.each([
    ["a terminal card", {}, { style: "terminal" }],
    ["animations on", {}, { animations: true }],
    ["CSS of the person's own", {}, { customCss: "rect{}" }],
    ["another section", { steam: { enabled: true, sections: ["statistics"] } }, {}],
    ["a plugin that failed", { steam: custom({ custom_design: "nope" }) }, {}],
  ])("stays a card with %s", async (_what, more, options) => {
    const result = await card({ github: own(svg(300, 100)), ...more }, options as Partial<SvgConfig>)
    expect(isFile(result)).toBe(false)
    expect(result.narrow).toBeNull()
  })

  it("has no phone version in half, and no word about one without tiles", async () => {
    const half = await card({ github: own(svg(300, 100)) }, { size: "half" })
    expect(isFile(half)).toBe(true)
    expect(half.narrow).toBeNull()
    expect((await card({ github: own(svg(300, 100)) }, { tiles: false })).narrow).toBeUndefined()
  })

  // What only the narrow drawing reads could fail, for nothing, a card nobody draws it for
  it.each([
    ["a full card of drawings only", {}, {}, true],
    ["a half one", {}, { size: "half" }, false],
    ["one without tiles", {}, { tiles: false }, false],
    ["a terminal card", {}, { style: "terminal" }, false],
    ["animations on", {}, { animations: true }, false],
    ["CSS of the person's own", {}, { customCss: "rect{}" }, false],
    ["another section", { steam: { enabled: true, sections: ["statistics"] } }, {}, false],
  ])("tells the plugins whether a phone version may be drawn: %s", async (_what, more, options, expected) => {
    const fetchData = vi.spyOn(PluginManager.getInstance().get("github")!, "fetchData")
    try {
      await card({ github: own(svg(300, 100)), ...more }, options as Partial<SvgConfig>)
      expect(fetchData.mock.calls[0]![0]).toMatchObject({ phoneVersion: expected })
    } finally {
      fetchData.mockRestore()
    }
  })

  it("has no phone version without a narrower drawing", async () => {
    expect((await card({ github: own() })).narrow).toBeNull()
  })

  it("shows a phone the half card with the person's narrow drawings", async () => {
    const result = await card({
      github: own(svg(415, 200, '<circle id="narrow"/>')),
      steam: custom({ custom_design: "own", custom_svg: svg(415, 50, '<path id="same"/>') }),
    })
    expect(result.height).toBe(200 + 100)
    expect(result.narrow).toMatch(/^<svg [^>]*width="415" height="250"/)
    expect(result.narrow).toContain('id="c_github__narrow"')
    expect(result.narrow).toContain('id="c_steam__same"')
  })

  it("shows a phone the half of a design that has a full one", async () => {
    const result = await card({ github: custom({ custom_design: "city" }) })
    expect(result.narrow).toMatch(/^<svg [^>]*width="415"/)
    expect(result.narrow).not.toBe(result.svg)
  })

  it("goes without a phone version that cannot be drawn: a phone is shown the card", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {})
    const github = own(svg(300, 100, RINGS))
    Object.assign(github.sectionConfigs.custom, { custom_fields: { many: 50 } })
    const result = await card({ github })
    expect(isFile(result)).toBe(true)
    expect(result.narrow).toBeNull()
    expect(String(warned.mock.calls)).toContain("narrow.render_failed")
  })

  it("leaves the phone version out of the answer when something else fails, so the stored one stays", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const source = PluginManager.getInstance().get("github")!.custom!
    vi.spyOn(source, "values")
      .mockImplementationOnce(source.values)
      .mockImplementation(() => {
        throw new Error("not a drawing's fault")
      })
    const result = await card({ github: own(svg(300, 100)) })
    expect(isFile(result)).toBe(true)
    expect(result.tiles).toEqual([])
    expect("narrow" in result).toBe(false)
  })
})

describe("the tiles of drawings", () => {
  const item = (more: Record<string, unknown>) => ({ url: "https://a.dev", custom_design: "own", ...more })
  const websites = (items: unknown[]) => ({
    enabled: true,
    sections: ["websites"],
    sectionConfigs: { websites: { websites_variant: "pill", websites_items: items, websites_autofill: false } },
  })

  it("are files of each drawing at its own size, with the narrow one beside it", async () => {
    const items = [
      item({ custom_svg: svg(200, 46, '<text font-weight="600">a</text>'), custom_svg_narrow: svg(90, 30) }),
      item({ url: "https://b.dev", custom_svg: svg(120, 46) }),
    ]
    const result = await card({ websites: websites(items) }, { dev: false, size: "half" })
    expect(result._debug.pluginsErrors).toEqual({})
    const [first, second] = result.tiles!
    expect(first).toMatchObject({ href: "https://a.dev/", layout: "drawing", width: 200, height: 46 })
    expect(first!.svg).toMatch(/^<svg [^>]*width="200" height="46"/)
    expect(weightsIn(first!.svg)).toEqual([600])
    expect(first!.variants!.narrow).toMatch(/^<svg [^>]*width="90" height="30"/)
    expect(second).toMatchObject({ width: 120, height: 46 })
    expect("variants" in second!).toBe(false)
    // The card is the sites' section, not a section of drawings
    expect(isFile(result)).toBe(false)
    expect(result.narrow).toBeNull()
  })

  it("leave out a phone version that cannot be drawn, and the card is generated", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {})
    const items = [
      item({ custom_svg: svg(200, 46), custom_svg_narrow: svg(90, 30, RINGS), custom_fields: { many: 50 } }),
      item({ url: "https://b.dev", custom_svg: svg(120, 46), custom_svg_narrow: svg(80, 30) }),
    ]
    const result = await card({ websites: websites(items) }, { dev: false, size: "half" })
    expect(result._debug.pluginsErrors).toEqual({})
    const [first, second] = result.tiles!
    expect(first).toMatchObject({ width: 200, height: 46 })
    expect("variants" in first!).toBe(false)
    expect(second!.variants!.narrow).toMatch(/^<svg [^>]*width="80" height="30"/)
    expect(String(warned.mock.calls)).toContain("a.dev: Custom drawing")
  })

  it("has Poppins in a terminal card of them", async () => {
    const result = await card(
      { websites: websites([item({ custom_svg: svg(200, 46) })]) },
      { dev: false, style: "terminal" }
    )
    expect(result.svg).toMatch(/@font-face\s*\{[^}]*Poppins/)
  })
})
