import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { nounFor } from "../utils/number"
import { PluginManager } from "./manager"
import { PLUGINS_METADATA } from "./metadata"

/** The example data of a plugin with 1 for every count. */
function ones(value: unknown): unknown {
  if (typeof value === "number") return 1
  if (typeof value === "string") return /^\d+$/.test(value) ? "1" : value
  if (Array.isArray(value)) return value.map(ones)
  if (value === null || typeof value !== "object" || value instanceof Date) return value
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, ones(inner)]))
}

/** Names in the example data that come right after a number, such as a place in a list. */
const NAMES = /^1 (binary releases|elias|expressjs|tailwindlabs)$/

/** What a reader of the card meets: its text, and what a mouse or a screen reader is told. */
function wordsOf(html: string): string[] {
  const told = [...html.matchAll(/(?:title|aria-label)="([^"]*)"/g)].map((match) => match[1]!)
  const text = html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ")
  return [text.replace(/\s+/g, " "), ...told]
}

/** "1 repositories", but not "this", "1 loss" or a label before its own number, as in "issues 1". */
const ONE_IN_THE_PLURAL = /(?<![\w.,:/-])1 (?:[a-z.]+ )?(?!this\b)[a-z]*[a-rt-z]s\b(?! 1\b)/g

/** Every way to draw a plugin: all of it in each style and size, and each choice of each option in its own section. */
function* waysToDraw(name: string): Generator<Record<string, unknown>> {
  // Not the custom section: what a drawing writes is its author's text, and the template
  // language has no way to pick a singular.
  const sections = (
    PLUGINS_METADATA[name as "github"].sections as Array<{
      id: string
      configOptions?: Array<{ key: string; options?: Array<{ value: unknown }> }>
    }>
  ).filter(({ id }) => id !== "custom")
  const choices = sections.flatMap(({ id, configOptions = [] }) =>
    configOptions.flatMap(({ key, options = [] }) => options.map(({ value }) => ({ sections: [id], [key]: value })))
  )
  for (const style of ["default", "terminal"])
    for (const size of ["half", "full"])
      for (const choice of [{ sections: sections.map(({ id }) => id) }, ...choices]) yield { style, size, ...choice }
}

describe("a count of one", () => {
  it("takes the singular, however the count is written", () => {
    expect([0, 1, 2, "1", "1.0K"].map((count) => nounFor(count, "repository", "repositories"))).toEqual([
      "repositories",
      "repository",
      "repositories",
      "repository",
      "repositories",
    ])
  })

  // "Contributed to 1 repositories" (issue #224). A name over or under its number, such as
  // "Stars", is a label and starts with a capital: it stays as it is.
  it.each(Object.keys(PLUGINS_METADATA))(
    "%s never says it in the plural",
    async (name) => {
      const plugin = PluginManager.getInstance().get(name)!
      const found = new Set<string>()
      let data: unknown
      for (const way of waysToDraw(name)) {
        const config = { ...plugin.config, enabled: true, ...way } as never
        // The first way has every section, so its data serves the others too.
        data ??= ones(await plugin.fetchData(config, true, undefined, true))
        for (const words of wordsOf(renderToStaticMarkup(plugin.render(config, data as never))))
          for (const [match] of words.matchAll(ONE_IN_THE_PLURAL)) if (!NAMES.test(match)) found.add(match)
      }

      expect([...found].join(", ")).toBe("")
    },
    30_000
  )
})
