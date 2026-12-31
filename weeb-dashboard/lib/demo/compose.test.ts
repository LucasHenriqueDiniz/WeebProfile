import { afterEach, describe, expect, it, vi } from "vitest"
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
