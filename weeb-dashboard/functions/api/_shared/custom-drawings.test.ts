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
})
