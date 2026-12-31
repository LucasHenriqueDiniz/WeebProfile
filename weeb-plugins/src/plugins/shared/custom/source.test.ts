import { describe, expect, it, vi } from "vitest"
import { DrawingError } from "./drawing-error"
import type { DrawingUse, ReadDrawingUse } from "./template"
import { chosenDrawing, type CustomSource, customDrawing, EVERYTHING, MAX_DRAWN_ITEMS, withCustomData } from "./source"

const svg = (body: string, height = 100) => `<svg viewBox="0 0 415 ${height}">${body}</svg>`

const designs = [
  { id: "first", name: "First", half: svg("<text>{{followers}}</text>") },
  { id: "second", name: "Second", half: svg("<text>half</text>"), full: svg("<text>full</text>") },
]

type Config = { sections?: string[]; size?: string; [key: string]: unknown }
type Data = { followers?: number }

const source = (
  fetchConfig: (config: Config, use: DrawingUse) => Config = (config) => config
): CustomSource<Config, Data> => ({
  designs,
  items: { games: ["followers"] },
  values: (_config, data) => ({ followers: data.followers }),
  fetchConfig: fetchConfig as unknown as CustomSource<Config, Data>["fetchConfig"],
})

describe("chosenDrawing", () => {
  it("draws the first design by default", () => {
    expect(chosenDrawing({}, designs, "half")).toEqual({ text: designs[0]!.half, fields: {} })
  })

  it("draws the full drawing of a full card, and the half one when there is no full", () => {
    expect(chosenDrawing({ custom_design: "second" }, designs, "half").text).toBe(designs[1]!.half)
    expect(chosenDrawing({ custom_design: "second" }, designs, "full").text).toBe(designs[1]!.full)
    expect(chosenDrawing({ custom_design: "first" }, designs, "full").text).toBe(designs[0]!.half)
  })

  it("draws the person's drawing in both sizes", () => {
    const options = { custom_design: "own", custom_svg: svg("<g/>") }
    expect(chosenDrawing(options, designs, "half").text).toBe(options.custom_svg)
    expect(chosenDrawing(options, designs, "full").text).toBe(options.custom_svg)
  })

  it.each([undefined, "", "  \n", 5])("draws the first design when own has no drawing (%j)", (custom_svg) => {
    const options = { custom_design: "own", custom_svg: custom_svg as string }
    expect(chosenDrawing(options, designs, "half").text).toBe(designs[0]!.half)
  })

  it("refuses a design that does not exist", () => {
    expect(() => chosenDrawing({ custom_design: "nope" }, designs, "half")).toThrowError(
      new DrawingError("unknown_design", { detail: "nope" })
    )
    expect(() => chosenDrawing({ custom_design: "nope" }, designs, "half")).toThrow(
      'Custom drawing: there is no design called "nope"'
    )
  })

  it("leaves out fields that are not text or a finite number", () => {
    const custom_fields = { sky: "#fff", size: 3, no: null, nan: NaN, big: Infinity, on: true, list: [1], o: {} }
    expect(chosenDrawing({ custom_fields }, designs, "half").fields).toEqual({ sky: "#fff", size: 3 })
  })

  it.each(["text", 3, null, ["a"]])("leaves out fields that are not an object (%j)", (custom_fields) => {
    expect(chosenDrawing({ custom_fields: custom_fields as never }, designs, "half").fields).toEqual({})
  })
})

describe("withCustomData", () => {
  it("is the same object without the section", () => {
    const fetchConfig = vi.fn((config: Config) => config)
    const config: Config = { sections: ["profile"], custom_design: "nope" }
    expect(withCustomData(config, source(fetchConfig))).toBe(config)
    expect(fetchConfig).not.toHaveBeenCalled()
  })

  it("takes the section out and asks the plugin for what the drawing uses", () => {
    const fetchConfig = vi.fn((config: Config, use: DrawingUse) => ({
      ...config,
      sections: [...new Set([...config.sections!, ...(use.names.has("followers") ? ["profile"] : [])])],
    }))
    const out = withCustomData({ sections: ["custom"] }, source(fetchConfig))
    expect(out.sections).toEqual(["profile"])
    expect(fetchConfig.mock.calls[0]![0].sections).toEqual([])
  })

  it("keeps the card's own sections, once each", () => {
    const fetchConfig = vi.fn((config: Config) => ({
      ...config,
      sections: [...new Set([...config.sections!, "profile"])],
    }))
    const out = withCustomData({ sections: ["profile", "custom", "activity"] }, source(fetchConfig))
    expect(out.sections).toEqual(["profile", "activity"])
  })

  it("throws on a drawing that cannot be read, before any request", () => {
    const fetchConfig = vi.fn((config: Config) => config)
    const config: Config = { sections: ["custom"], custom_design: "own", custom_svg: svg("{{#repeat 2}}") }
    expect(() => withCustomData(config, source(fetchConfig))).toThrow("{{#repeat 2}} is never closed")
    expect(fetchConfig).not.toHaveBeenCalled()
  })

  it("knows a field of the plugin's lists from a variable", () => {
    const fetchConfig = vi.fn((config: Config, use: DrawingUse) => ({
      ...config,
      names: [...(use as ReadDrawingUse).names],
    }))
    const own = svg("{{#games}}{{followers}}{{/games}}")
    const out = withCustomData({ sections: ["custom"], custom_design: "own", custom_svg: own }, source(fetchConfig))
    expect(out).toHaveProperty("names", ["games"])
  })

  it("asks for what the drawing of this size uses", () => {
    const names: string[][] = []
    const fetchConfig = vi.fn((config: Config, use: DrawingUse) => {
      names.push([...(use as ReadDrawingUse).names])
      return config
    })
    const two = {
      ...source(fetchConfig),
      designs: [{ id: "a", name: "A", half: svg("{{followers}}"), full: svg("{{stars}}") }],
    }
    withCustomData({ sections: ["custom"] }, two)
    withCustomData({ sections: ["custom"], size: "full" }, two)
    withCustomData({ sections: ["custom"], size: "full", phoneVersion: true }, two)
    expect(names).toEqual([["followers"], ["stars"], ["stars", "followers"]])
  })
})

describe("customDrawing", () => {
  const config: Config = { sections: ["custom"], size: "half" }

  it("draws 415 wide, or 830 in a full card, scoped to the plugin", () => {
    const half = customDrawing("github", source(), config, { followers: 7 })
    expect([half.width, half.height]).toEqual([415, 100])
    expect(half.svg).toContain('class="c_github"')
    expect(half.svg).toContain("<text>7</text>")
    const full = customDrawing("github", source(), { ...config, size: "full" }, { followers: 7 })
    expect([full.width, full.height]).toEqual([830, 200])
  })

  it("draws once per data object", () => {
    const values = vi.fn(() => ({ followers: 1 }))
    const spied = { ...source(), values }
    const data = { followers: 1 }
    const first = customDrawing("github", spied, config, data)
    expect(customDrawing("github", spied, { ...config }, data)).toBe(first)
    expect(values).toHaveBeenCalledTimes(1)
    expect(customDrawing("github", spied, config, { followers: 1 })).not.toBe(first)
  })

  it.each([
    ["size", { size: "full" }],
    ["design", { custom_design: "second" }],
    ["fields", { custom_fields: { a: "b" } }],
    ["remote images", { previewImages: true }],
  ])("draws again when the %s changes", (_what, change) => {
    const data = { followers: 1 }
    const spied = source()
    const first = customDrawing("github", spied, config, data)
    expect(customDrawing("github", spied, { ...config, ...change }, data)).not.toBe(first)
  })

  it("keeps the drawings of two plugins apart", () => {
    const data = { followers: 1 }
    expect(customDrawing("github", source(), config, data).svg).toContain("c_github")
    expect(customDrawing("steam", source(), config, data).svg).toContain("c_steam")
  })

  it("draws with the person's values when the config has them", () => {
    const values = vi.fn(() => ({ followers: 1 }))
    const spied = { ...source(), values }
    const previewValues = { followers: 42 }
    const first = customDrawing("github", spied, { ...config, previewValues }, { followers: 1 })
    expect(first.svg).toContain("<text>42</text>")
    expect(values).not.toHaveBeenCalled()
    // Kept by the values, not by the sample data
    expect(customDrawing("github", spied, { ...config, previewValues }, { followers: 2 })).toBe(first)
    const other = customDrawing("github", spied, { ...config, previewValues: { followers: 43 } }, { followers: 1 })
    expect(other.svg).toContain("<text>43</text>")
  })

  it.each([undefined, null, "x"])("draws the data when previewValues is %j", (previewValues) => {
    expect(customDrawing("github", source(), { ...config, previewValues }, { followers: 7 }).svg).toContain(">7<")
  })

  it("draws data that is not an object", () => {
    const tolerant = { ...source(), values: () => ({ followers: 2 }) }
    expect(customDrawing("github", tolerant, config, undefined as never).svg).toContain(">2<")
  })
})

describe("EVERYTHING", () => {
  it("has every name and every field, and as many items as are drawn", () => {
    expect(EVERYTHING.names.has("anything")).toBe(true)
    expect(EVERYTHING.fields("any").has("field")).toBe(true)
    expect(EVERYTHING.items("any")).toBe(MAX_DRAWN_ITEMS)
  })
})
