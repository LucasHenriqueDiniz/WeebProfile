import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { generateSvg } from "./svg-generator"

/** The "Custom" section through the generator, as a stored card is drawn. */

const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

// The sample data has pictures on the network: here every one of them is this pixel
beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async () => new Response(Buffer.from(PIXEL, "base64"), { headers: { "content-type": "image/png" } })
  )
})
afterEach(() => vi.restoreAllMocks())

const card = (
  plugins: Record<string, Record<string, unknown>>,
  style: "default" | "terminal" = "default",
  size: "half" | "full" = "half"
) =>
  generateSvg({
    style,
    size,
    dev: true,
    hideTerminalHeader: true,
    pluginsOrder: Object.keys(plugins),
    plugins: plugins as never,
  }) as unknown as Promise<{ svg: string; height: number; _debug: { pluginsErrors: Record<string, string> } }>

const custom = (options: Record<string, unknown> = {}, sections = ["custom"]) => ({
  enabled: true,
  username: "preview",
  sections,
  sectionConfigs: { custom: options },
})

const own = (svg: string) => custom({ custom_design: "own", custom_svg: svg })

/** A plugin's drawing: a card of drawings only is a file of them, without sections. */
const drawingOf = (svg: string, plugin: string) =>
  new RegExp(`<svg xmlns="[^"]*" class="c_${plugin}[ "][\\s\\S]*?</svg>`).exec(svg)![0]

/** Every id, class and keyframe name a drawing defines. */
function names(drawing: string): Set<string> {
  const found = new Set<string>()
  for (const [, id] of drawing.matchAll(/<(?!section)[^>]*?\sid="([^"]+)"/g)) found.add(`#${id}`)
  for (const [, classes] of drawing.matchAll(/\sclass="([^"]*)"/g)) {
    for (const name of classes!.split(/\s+/)) if (name) found.add(`.${name}`)
  }
  for (const [, frames] of drawing.matchAll(/@keyframes\s+([\w-]+)/g)) found.add(`@${frames}`)
  return found
}

describe("generateSvg with a drawing", () => {
  it("is as tall as the drawing when the card holds nothing else", async () => {
    expect((await card({ github: custom({ custom_design: "aquarium" }) })).height).toBe(281)
    expect((await card({ github: custom({ custom_design: "city" }) }, "default", "full")).height).toBe(350)
  })

  it("has the card's margin and 8px on each side with any other section", async () => {
    const other = await card({ github: custom({}, ["activity"]) })
    const same = await card({ github: custom({ custom_design: "aquarium", drawingGap: 999 }, ["custom", "activity"]) })
    expect(same.height).toBe(281 + 16 + other.height)
    const steam = { enabled: true, sections: ["statistics"] }
    const alone = await card({ steam })
    const apart = await card({ github: custom({ custom_design: "aquarium" }), steam })
    expect(apart.height).toBe(281 + 16 + alone.height)
  })

  it("keeps the names of two drawings apart", async () => {
    const { svg, _debug } = await card({ github: custom({ custom_design: "aquarium" }), steam: custom() })
    expect(_debug.pluginsErrors).toEqual({})
    const github = names(drawingOf(svg, "github"))
    const steam = names(drawingOf(svg, "steam"))
    expect(github.size).toBeGreaterThan(5)
    expect(steam.size).toBeGreaterThan(5)
    expect([...github].filter((name) => steam.has(name))).toEqual([])
  })

  it("draws the same with the settings kept apart for the person's drawing", async () => {
    const options = { custom_design: "aquarium" }
    const [without, with_] = await Promise.all([
      card({ github: custom(options) }),
      card({ github: custom({ ...options, custom_svg: "<svg/>", custom_own_fields: { water: "#ff0000" } }) }),
    ])
    expect(with_.svg).toBe(without.svg)
  })

  it("reports a drawing with an error, with its line", async () => {
    const { _debug } = await card({ github: own('<svg viewBox="0 0 415 100">\n<g>\n{{1 +}}\n</g></svg>') })
    expect(_debug.pluginsErrors.github).toBe("Custom drawing, line 3: cannot read {{1 +}}")
  })

  it("draws a hostile drawing clean", async () => {
    const { svg, _debug } = await card({
      github: own(
        '<svg viewBox="0 0 415 100" onload="alert(1)"><script>alert(2)</script>' +
          '<image href="https://evil.example/pixel.png"/><a href="javascript:alert(3)"><rect onclick="x()"/></a>' +
          "<foreignObject><iframe/></foreignObject><style>@import url(https://evil.example/x.css);</style></svg>"
      ),
    })
    expect(_debug.pluginsErrors).toEqual({})
    const drawing = drawingOf(svg, "github")
    for (const bad of ["onload", "onclick", "<script", "javascript:", "evil.example", "<iframe", "<foreignObject"]) {
      expect(drawing).not.toContain(bad)
    }
  })

  it("never lets a stored card ask for remote images", async () => {
    const { svg } = await card({
      github: {
        ...own('<svg viewBox="0 0 415 100"><image href="{{bio}}"/><image href="{{avatar}}"/></svg>'),
        previewImages: true,
      },
    })
    expect(drawingOf(svg, "github")).not.toMatch(/href="https:/)
  })

  it("embeds Poppins in a terminal card with a drawing, and only then", async () => {
    const poppins = /@font-face\s*\{[^}]*font-family:\s*['"]?Poppins/
    expect((await card({ github: custom() }, "terminal")).svg).toMatch(poppins)
    expect((await card({ github: custom({}, ["activity"]) }, "terminal")).svg).not.toMatch(poppins)
  })
})
