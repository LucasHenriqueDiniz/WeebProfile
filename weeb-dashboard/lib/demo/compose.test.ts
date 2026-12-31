import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import "@weeb/weeb-plugins/plugins/manager"
import { composeCard } from "./compose"

/** The card of the demonstration with a drawing: what was made, not the example image. */

afterEach(() => vi.restoreAllMocks())

/** The text of the file behind the address, and how tall it is. */
async function compose(config: object, sections = ["custom"]) {
  let made!: Blob
  vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    made = blob as Blob
    return "blob:card"
  })
  await composeCard([{ plugin: "github", sections, config }], "default", "half")
  const svg = await made.text()
  return { svg, height: Number(/^<svg[^>]*height="(\d+)"/.exec(svg)![1]) }
}

const own = {
  custom_design: "own",
  custom_svg: '<svg viewBox="0 0 415 100">{{$word = Hello}}<text>{{$word}} {{login}}</text></svg>',
}

describe("composeCard with a drawing", { timeout: 60_000 }, () => {
  it("draws the person's drawing with its settings and the sample data, and the font in the file", async () => {
    vi.stubGlobal("fetch", async (url: unknown) =>
      String(url).startsWith("/api/fonts/")
        ? new Response("font", { headers: { "content-type": "font/woff2" } })
        : new Response(null, { status: 404 })
    )
    const { svg, height } = await compose({
      sectionConfigs: { custom: { ...own, custom_fields: { word: "Howdy" } } },
    })
    expect(svg).toMatch(/<text>Howdy [^<{]+<\/text>/)
    expect(svg).toContain("data:font/woff2;base64,")
    expect(svg).not.toContain("/api/fonts")
    expect(height).toBe(100)
    vi.unstubAllGlobals()
  })

  it("leaves the system's font when it cannot be had", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }))
    const { svg } = await compose({ sectionConfigs: { custom: own } })
    expect(svg).toContain("Hello ")
    expect(svg).not.toContain("@font-face")
    vi.unstubAllGlobals()
  })
})

/** The banner and pill styles of Websites, drawn with what the person typed. */
describe("composeCard with the person's sites", { timeout: 60_000 }, () => {
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  beforeEach(() => {
    vi.stubGlobal("fetch", async (url: unknown) =>
      String(url).endsWith(".png")
        ? new Response(PNG, { headers: { "content-type": "image/png" } })
        : new Response(null, { status: 404 })
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  async function composeSites(options: object) {
    let made!: Blob
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      made = blob as Blob
      return "blob:card"
    })
    const config = { sectionConfigs: { websites: options } }
    await composeCard([{ plugin: "websites", sections: ["websites"], config }], "default", "half")
    const svg = await made.text()
    return { svg, height: Number(/^<svg[^>]*height="(\d+)"/.exec(svg)![1]) }
  }

  const items = [{ url: "one.dev", title: "My own title" }, { url: "two.dev" }]

  it("shows the typed titles and the invented pages of the others, in the card's rows", async () => {
    const { svg, height } = await composeSites({ websites_variant: "banner", websites_items: items })
    expect(svg).toContain("My own")
    expect(svg).toContain("Pixel Diner")
    expect(svg).not.toContain("Sora's Garden")
    expect(svg).toContain("data:image/png;base64,")
    // The title and its space, then two banners one under the other
    expect(height).toBe(50 + 190 + 8 + 190)
  })

  it("leaves out the title when the card hides it", async () => {
    const { height } = await composeSites({
      websites_variant: "banner",
      websites_items: items,
      websites_hide_title: true,
    })
    expect(height).toBe(190 + 8 + 190)
  })
})
