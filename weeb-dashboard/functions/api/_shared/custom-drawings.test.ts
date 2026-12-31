import { MAX_FIELDS, MAX_TEXT_FIELD_CHARS } from "@weeb/weeb-plugins/custom"
import { describe, expect, it } from "vitest"
import { checkDrawings } from "./custom-drawings"

const GOOD = `<svg viewBox="0 0 415 100">
  <!-- mine -->
  <style>.a { fill: {{$sky "Sky" = #67dcee}} }</style>
  <text class="a" x='10' y="20">{{username|16}}</text>
  {{#top 3}}<text y="{{i * 20 + 40}}">{{name}}</text>{{/top}}
</svg>`

const HOSTILE = `<svg viewBox="0 0 415 100" onload="steal()">
  <script>steal()</script>
  <foreignObject><div>html</div></foreignObject>
  <style>@import url(https://evil.example/a.css); rect { fill: red }</style>
  <image href="https://evil.example/pixel.png" width="1" height="1"/>
  <a href="javascript:steal()"><text>link</text></a>
  <use href="javascript:steal()"/>
  <text>kept</text>
</svg>`

const BROKEN = `<svg viewBox="0 0 415 100">
  <text>NOT-IN-THE-ANSWER</text>
  {{#top 3}}<text>NOT-IN-THE-ANSWER</text>
</svg>`

const github = (options: Record<string, unknown>) => ({
  github: { enabled: true, sections: ["custom"], sectionConfigs: { custom: options } },
})

const stored = (result: ReturnType<typeof checkDrawings>) => {
  expect(result.ok).toBe(true)
  return (result as { pluginsConfig: Record<string, any> }).pluginsConfig
}

async function refused(config: Record<string, unknown>) {
  const result = checkDrawings(config)
  expect(result.ok).toBe(false)
  const { response } = result as { response: Response }
  expect(response.status).toBe(400)
  return (await response.json()) as { error: string; drawing?: Record<string, unknown> }
}

function expectClean(text: string) {
  expect(text).not.toMatch(/script|onload|steal|foreignObject|@import|evil\.example|javascript:/)
  expect(text).toContain("<text>kept</text>")
}

describe("checkDrawings", () => {
  it("stores a good drawing exactly as written", () => {
    const config = github({ custom_design: "own", custom_svg: GOOD, custom_fields: { sky: "#fff" } })
    expect(stored(checkDrawings(config))).toBe(config)
  })

  it("stores a hostile drawing without what would run or load", () => {
    const clean = stored(checkDrawings(github({ custom_svg: HOSTILE })))
    expectClean(clean.github.sectionConfigs.custom.custom_svg)
  })

  it("refuses a drawing with an error, saying which plugin, what and where", async () => {
    const body = await refused(github({ custom_svg: BROKEN }))

    expect(body.drawing).toEqual({ plugin: "github", code: "unclosed_block", line: 3, detail: expect.any(String) })
    expect(body.error).toContain("line 3")
    expect(Object.keys(body).sort()).toEqual(["drawing", "error"])
    expect(JSON.stringify(body)).not.toContain("NOT-IN-THE-ANSWER")
  })

  it("checks the keys at the root of a plugin, inside any section and in its fields, in every plugin", () => {
    const config = {
      github: { sections: ["custom"], custom_svg: HOSTILE, fields: { custom_svg: HOSTILE } },
      steam: { sections: ["custom"], sectionConfigs: { some_other_section: { custom_svg: HOSTILE } } },
    }
    const clean = stored(checkDrawings(config))

    expectClean(clean.github.custom_svg)
    expectClean(clean.github.fields.custom_svg)
    expectClean(clean.steam.sectionConfigs.some_other_section.custom_svg)
  })

  it("does not change the config it was given", () => {
    const config = github({ custom_svg: HOSTILE })
    const before = structuredClone(config)
    stored(checkDrawings(config))
    expect(config).toEqual(before)
  })

  it("gives a config without Custom back as the same object", () => {
    const config = {
      github: { enabled: true, sections: ["profile"], sectionConfigs: { profile: { profile_hide_title: true } } },
      websites: { enabled: true, sections: ["websites"] },
      odd: "not a config",
      none: null,
    }
    expect(stored(checkDrawings(config))).toBe(config)
  })

  it("leaves alone an empty drawing and keys with no value", () => {
    for (const options of [
      { custom_svg: "" },
      { custom_svg: "  \n " },
      { custom_svg: null, custom_fields: null, custom_design: null },
      { custom_svg: undefined, custom_fields: undefined, custom_design: undefined },
      { custom_fields: {} },
    ]) {
      const config = github(options)
      expect(stored(checkDrawings(config))).toBe(config)
    }
  })

  it.each([
    ["custom_svg", 1],
    ["custom_svg", {}],
    ["custom_svg", ["<svg/>"]],
    ["custom_fields", "sky"],
    ["custom_fields", ["#fff"]],
    ["custom_fields", 3],
    ["custom_fields", { sky: true }],
    ["custom_fields", { sky: null }],
    ["custom_fields", { sky: {} }],
    ["custom_fields", { sky: Infinity }],
    ["custom_own_fields", "sky"],
    ["custom_own_fields", { sky: true }],
    ["custom_own_fields", { ["n".repeat(61)]: 1 }],
    ["custom_design", 1],
    ["custom_design", {}],
    ["custom_design", "d".repeat(61)],
  ])("refuses a %s of %j", async (key, value) => {
    const body = await refused(github({ [key]: value }))
    expect(Object.keys(body)).toEqual(["error"])
    expect(body.error).toContain(key)
  })

  it("takes as many fields, as long a name and as long a value as the limits, and not one more", async () => {
    const fields = (count: number) => Object.fromEntries(Array.from({ length: count }, (_, i) => [`f${i}`, i]))
    const ok = github({
      custom_design: "d".repeat(60),
      custom_fields: { ...fields(MAX_FIELDS - 2), ["n".repeat(60)]: 1, long: "v".repeat(MAX_TEXT_FIELD_CHARS) },
    })
    expect(stored(checkDrawings(ok))).toBe(ok)

    await refused(github({ custom_fields: fields(MAX_FIELDS + 1) }))
    await refused(github({ custom_fields: { ["n".repeat(61)]: 1 } }))
    await refused(github({ custom_fields: { long: "v".repeat(MAX_TEXT_FIELD_CHARS + 1) } }))
  })

  const PNG = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString("base64")}`
  /** A PNG of this many bytes. */
  const png = (bytes: number) => {
    const data = Buffer.alloc(bytes)
    data.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    return `data:image/png;base64,${data.toString("base64")}`
  }
  it("counts the repeats with the settings of the drawing that is shown", async () => {
    const custom_svg = `<svg viewBox="0 0 415 100">{{$copies = 1}}\n{{#repeat $copies}}<circle r="1"/>{{/repeat}}</svg>`
    const own = { custom_design: "own", custom_svg, custom_fields: { copies: 2_000 } }
    expect(stored(checkDrawings(github(own)))).toEqual(github(own))

    const many = { copies: 2_100 }
    const wrong = { plugin: "github", code: "too_many_repeats", line: 2, detail: expect.any(String) }
    expect((await refused(github({ ...own, custom_fields: many }))).drawing).toEqual(wrong)

    // The card is drawn all the same without the phone version, and with a design on it
    for (const options of [
      { custom_design: "own", custom_svg: GOOD, custom_svg_narrow: custom_svg, custom_fields: many },
      { custom_design: "city", custom_svg, custom_fields: many },
      { custom_design: "city", custom_svg, custom_own_fields: many },
    ]) {
      const config = github(options)
      expect(stored(checkDrawings(config))).toBe(config)
    }
  })

  it("counts the pictures kept apart for the person's drawing in the card's size", async () => {
    const items = Array.from({ length: 24 }, (_, i) => ({
      url: `https://s${i}.dev`,
      custom_own_fields: { face: png(79_000) },
    }))
    const body = await refused({ websites: { sections: ["websites"], websites_items: items } })
    expect((body as { code?: string }).code).toBe("CARD_TOO_LARGE")
  })

  const websites = (items: unknown[]) => ({
    websites: { enabled: true, sections: ["websites"], websites_items: items },
  })

  it("checks a phone version like a drawing, and says it was that one", async () => {
    const clean = stored(checkDrawings(github({ custom_svg: GOOD, custom_svg_narrow: HOSTILE })))
    expectClean(clean.github.sectionConfigs.custom.custom_svg_narrow)
    expect(clean.github.sectionConfigs.custom.custom_svg).toBe(GOOD)

    const body = await refused(github({ custom_svg: GOOD, custom_svg_narrow: BROKEN }))
    expect(body.drawing).toEqual({
      plugin: "github",
      narrow: true,
      code: "unclosed_block",
      line: 3,
      detail: expect.any(String),
    })
    expect((await refused(github({ custom_svg_narrow: 1 }))).error).toContain("custom_svg_narrow")
  })

  it("checks each item of a list, wherever the plugin's keys are looked for", () => {
    const item = { url: "https://a.example", custom_design: "own", custom_svg: HOSTILE, custom_svg_narrow: HOSTILE }
    const untouched = { url: "https://b.example" }
    const list = [untouched, item]
    const config = {
      websites: {
        websites_items: list,
        sectionConfigs: { websites: { websites_items: list } },
        fields: { websites_items: list },
        nonEssential: { websites_items: list, custom_svg: HOSTILE },
      },
    }
    const before = structuredClone(config)
    const clean = stored(checkDrawings(config))
    const { websites } = clean

    for (const items of [
      websites.websites_items,
      websites.sectionConfigs.websites.websites_items,
      websites.fields.websites_items,
      websites.nonEssential.websites_items,
    ]) {
      expectClean(items[1].custom_svg)
      expectClean(items[1].custom_svg_narrow)
      expect(items[0]).toBe(untouched)
    }
    expectClean(websites.nonEssential.custom_svg)
    expect(config).toEqual(before)
  })

  it("says which item's drawing is broken, counting from 0", async () => {
    const body = await refused(websites([{ custom_svg: GOOD }, { custom_svg: BROKEN }]))
    expect(body.drawing).toEqual({
      plugin: "websites",
      item: 1,
      code: "unclosed_block",
      line: 3,
      detail: expect.any(String),
    })
    expect(JSON.stringify(body)).not.toContain("NOT-IN-THE-ANSWER")

    const wrong = await refused(websites([{ custom_design: 3 }]))
    expect(wrong.error).toContain("websites_items[0]")
    expect(wrong.error).toContain("custom_design")
  })

  it("leaves a list of drawings that are fine, and of anything else, as the same object", () => {
    const config = {
      ...websites([{ url: "https://a.example", custom_svg: GOOD }, "text", null, 3, [HOSTILE]]),
      github: { sections: ["profile", "custom"] },
    }
    expect(stored(checkDrawings(config))).toBe(config)
  })

  it("takes an uploaded picture as the value of a setting, up to the size of an item's", async () => {
    for (const config of [
      github({ custom_fields: { photo: PNG } }),
      github({ custom_fields: { photo: png(80_000) } }),
      websites([{ custom_fields: { photo: png(1_000) } }]),
    ]) {
      expect(stored(checkDrawings(config))).toBe(config)
    }

    for (const photo of [
      png(80_001),
      `data:image/svg+xml;base64,${Buffer.from(`<svg>${"x".repeat(300)}</svg>`).toString("base64")}`,
      `data:image/png;base64,${"A".repeat(300)}`,
    ]) {
      await refused(github({ custom_fields: { photo } }))
    }
  })

  describe("the size of a card", () => {
    /** As many bytes in JSON as asked, with a drawing in it. */
    const sized = (bytes: number, drawing: Record<string, unknown> = { custom_svg: GOOD }) => {
      const config = { github: { ...drawing, filler: "" } }
      config.github.filler = "x".repeat(bytes - Buffer.byteLength(JSON.stringify(config)))
      return config
    }

    it.each([
      ["a drawing", { custom_svg: GOOD }],
      ["a phone version", { custom_svg_narrow: GOOD }],
      ["a picture in a setting", { custom_design: "city", custom_fields: { photo: PNG } }],
    ])("is up to 1 850 000 bytes in JSON with %s", async (_what, drawing) => {
      const fits = sized(1_850_000, drawing)
      expect(stored(checkDrawings(fits))).toBe(fits)

      const body = (await refused(sized(1_850_001, drawing))) as { code?: string; error: string }
      expect(body.code).toBe("CARD_TOO_LARGE")
      expect(body.error).toMatch(/smaller pictures or fewer drawings/i)
    })

    it("counts bytes, not characters, and drawings inside a list", async () => {
      const config = websites([{ custom_svg: GOOD, title: "é".repeat(1_000_000) }])
      expect(((await refused(config)) as { code?: string }).code).toBe("CARD_TOO_LARGE")
    })

    it("is not measured without a drawing", () => {
      for (const drawing of [{}, { custom_svg: "", custom_design: "city" }]) {
        const config = sized(1_850_001, drawing)
        expect(stored(checkDrawings(config))).toBe(config)
      }
    })
  })
})
