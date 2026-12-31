import { describe, expect, it, vi } from "vitest"
import type { ReadDrawingUse } from "./template"
import { type CustomSource, phoneDrawing, withCustomData } from "./source"

const svg = (body: string) => `<svg viewBox="0 0 415 100">${body}</svg>`
const designs = [
  { id: "one", name: "One", half: svg("<text>{{followers}}</text>") },
  {
    id: "two",
    name: "Two",
    half: svg("{{#games 2}}<text>{{title}}</text>{{/games}}"),
    full: svg("{{#games 5}}<text>{{hours}}</text>{{/games}}"),
  },
]

describe("the drawing of a phone", () => {
  it("is the person's narrow one", () => {
    const options = { custom_design: "own", custom_svg: svg("<g/>"), custom_svg_narrow: svg("<rect/>") }
    expect(phoneDrawing(options, designs)).toEqual({
      options: { ...options, custom_svg: options.custom_svg_narrow },
      narrower: true,
    })
  })

  it("is the same one when the person drew no narrow one", () => {
    for (const custom_svg_narrow of [undefined, "", "  ", 5]) {
      const options = { custom_design: "own", custom_svg: svg("<g/>"), custom_svg_narrow: custom_svg_narrow as string }
      expect(phoneDrawing(options, designs)).toEqual({ options, narrower: false })
    }
  })

  it("is the half of a design that has a full one", () => {
    expect(phoneDrawing({ custom_design: "two" }, designs).narrower).toBe(true)
    expect(phoneDrawing({ custom_design: "one" }, designs).narrower).toBe(false)
  })

  // Left in the card by someone who went back to a ready design
  it("takes no narrow drawing of the person's for a ready design", () => {
    const options = { custom_design: "one", custom_svg_narrow: svg("<rect/>") }
    expect(phoneDrawing(options, designs)).toEqual({ options, narrower: false })
  })
})

type Config = { sections?: string[]; size?: string; [key: string]: unknown }

describe("what a full card with a narrower drawing fetches", () => {
  const asked: ReadDrawingUse[] = []
  const source: CustomSource<Config, object> = {
    designs,
    items: { games: ["title", "hours"] },
    values: () => ({}),
    fetchConfig: vi.fn((config: Config, use: ReadDrawingUse) => {
      asked.push(use)
      return config
    }) as never,
  }
  const fetchedFor = (options: Config) => {
    asked.length = 0
    withCustomData({ sections: ["custom"], ...options }, source)
    const use = asked[0]!
    return { names: [...use.names].sort(), fields: [...use.fields("games")].sort(), games: use.items("games") }
  }

  it("is what both read", () => {
    expect(fetchedFor({ size: "full", phoneVersion: true, custom_design: "two" })).toEqual({
      names: ["games"],
      fields: ["hours", "title"],
      games: 5,
    })
    const own = { custom_design: "own", custom_svg: svg("{{a}}"), custom_svg_narrow: svg("{{b}}") }
    expect(fetchedFor({ size: "full", phoneVersion: true, ...own }).names).toEqual(["a", "b"])
  })

  // A terminal card, say: what only the narrow drawing reads could fail it for nothing
  it("is what the card reads when nobody will draw the narrower one", () => {
    const own = { custom_design: "own", custom_svg: svg("{{a}}"), custom_svg_narrow: svg("{{b}}") }
    for (const phoneVersion of [undefined, false]) {
      expect(fetchedFor({ size: "full", phoneVersion, ...own }).names).toEqual(["a"])
      expect(fetchedFor({ size: "full", phoneVersion, custom_design: "two" }).fields).toEqual(["hours"])
    }
  })

  it("is what the card reads in a half one", () => {
    const own = { custom_design: "own", custom_svg: svg("{{a}}"), custom_svg_narrow: svg("{{b}}") }
    expect(fetchedFor({ size: "half", ...own }).names).toEqual(["a"])
    expect(fetchedFor({ size: "half", custom_design: "two" }).fields).toEqual(["title"])
  })

  // It fails only the phone version, which is left out
  it("is not stopped by a narrow drawing that cannot be read", () => {
    const own = { custom_design: "own", custom_svg: svg("{{a}}"), custom_svg_narrow: "{{#x}}" + "y".repeat(300_000) }
    expect(fetchedFor({ size: "full", phoneVersion: true, ...own }).names).toContain("a")
  })
})
