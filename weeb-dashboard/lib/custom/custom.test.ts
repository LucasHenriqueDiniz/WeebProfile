// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { drawingFields } from "@weeb/weeb-plugins/custom"
import { PluginManager } from "@weeb/weeb-plugins/plugins/manager"
import { readSampleValues } from "@/lib/preview/sample-values"
import en from "@/public/locales/en/translation.json"
import es from "@/public/locales/es/translation.json"
import pt from "@/public/locales/pt/translation.json"
import { aiRequest } from "./ai-request"
import { drawingImage } from "./drawing-image"

const PLUGINS = ["github", "myanimelist", "steam"]
const sourceOf = (plugin: string) => PluginManager.getInstance().get(plugin)!.custom!

describe("the request for an AI", () => {
  it.each(PLUGINS)("has every variable of %s and no embedded picture", async (plugin) => {
    const sample = await readSampleValues(plugin, { username: "octocat" })
    const { items } = sourceOf(plugin)
    const values = Object.fromEntries(
      Object.entries(sample).map(([name, value]) => [
        name,
        typeof value === "string" && value.startsWith("http") ? "data:image/png;base64,AAAA" : value,
      ])
    )
    const request = aiRequest({ plugin, values, items, idea: "A boat", width: 415, language: "Spanish" })

    expect(request).toContain("My idea: A boat")
    for (const name of Object.keys(values)) expect(request).toContain(name)
    for (const fields of Object.values(items)) for (const field of fields) expect(request).toContain(field)
    expect(request).not.toContain("data:")
    expect(request).toContain("labels in Spanish")
  })
})

describe("the names of what a drawing can write", () => {
  it.each(PLUGINS)("are said in the three languages for %s", async (plugin) => {
    const sample = await readSampleValues(plugin, { username: "octocat" })
    const { items } = sourceOf(plugin)
    const chosen = Object.keys(sample).filter((name) => !(name in items) && name !== "avatar")
    expect(chosen.length).toBeGreaterThan(3)
    for (const locale of [en, es, pt]) {
      for (const name of chosen) {
        expect((locale.wizard.custom.names as Record<string, string>)[name], name).toBeTruthy()
      }
    }
  })
})

describe("the settings of the gallery's designs", () => {
  const designs = PLUGINS.flatMap((plugin) => sourceOf(plugin).designs)

  it.each(designs.map((design) => [design.id, design] as const))(
    "%s has a text for each in the three languages, the English one as in the drawing",
    (id, design) => {
      const declared = [design.half, design.full ?? ""].flatMap((text) => drawingFields(text))
      expect(declared.length).toBeGreaterThan(0)
      for (const { name, label } of declared) {
        for (const locale of [en, es, pt]) {
          const texts = (locale.wizard.custom.designs as Record<string, Record<string, string>>)[id]
          expect(texts?.[name], name).toBeTruthy()
        }
        expect((en.wizard.custom.designs as Record<string, Record<string, string>>)[id]![name]).toBe(label)
      }
    }
  )
})

describe("the picture of a drawing", () => {
  const drawing =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="1" height="1"><animate attributeName="x" dur="1s" values="0;1"/><set attributeName="y" to="1"/></rect><animateTransform attributeName="transform"/></svg>'

  it("stands still, with the font and the theme inside", () => {
    const address = drawingImage(drawing, {
      fonts: "@font-face{font-family:'Poppins'}",
      variables: { "--default-color-highlight": "#ff0000", "--default-color-raw": "}</style><script/>" },
    })
    const svg = decodeURIComponent(address.slice("data:image/svg+xml;charset=utf-8,".length))
    expect(address.startsWith("data:image/svg+xml")).toBe(true)
    expect(svg).not.toMatch(/<animate|<set|<script/)
    expect(svg).toContain("@font-face{font-family:'Poppins'}")
    expect(svg).toContain(":root{--default-color-highlight:#ff0000}")
    expect(svg).toContain("animation:none!important")
  })
})
