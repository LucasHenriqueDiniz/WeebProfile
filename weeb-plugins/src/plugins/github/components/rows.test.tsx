import { beforeAll, describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { PluginManager } from "../../manager"
import type { GithubData } from "../types"
import { LanguageDot } from "./rows"

/**
 * The language of a repository was written in the color GitHub gives it: JavaScript at 1.35:1
 * on a light page, PowerShell at 1.25:1 on a dark one.
 */

const SECTIONS = ["top_repositories", "starred_repositories", "featured_repositories"]
const LANGUAGES = [
  { name: "JavaScript", color: "#f1e05a" },
  { name: "PowerShell", color: "#012456" },
]
const plugin = PluginManager.getInstance().get("github")!
let mock: GithubData

beforeAll(async () => {
  const config = { ...plugin.config, sections: SECTIONS } as never
  // Every repository in the mock, wherever a section keeps it, in one of the two languages, and
  // with no description, which would take the place of the language's name
  let next = 0
  mock = JSON.parse(JSON.stringify(await plugin.fetchData(config, true, undefined, true)), (key, value) =>
    key === "primaryLanguage" && value ? LANGUAGES[next++ % 2] : key === "description" ? null : value
  )
})

const draw = (section: string) =>
  renderToStaticMarkup(
    plugin.render(
      { ...plugin.config, enabled: true, sections: [section], style: "default", size: "full" } as never,
      mock as never
    )
  )

describe("the language of a repository", () => {
  it.each(SECTIONS)("is written in the theme's color, with its own in a dot, %s", (section) => {
    const html = draw(section)

    for (const { name, color } of LANGUAGES) {
      const drawn = new RegExp(`<span[^>]*style="([^"]*)"></span><span([^>]*)>${name}</span>`).exec(html)
      expect(drawn, `${name} in ${section}`).not.toBeNull()
      expect(drawn![1]).toContain(`background-color:${color};box-shadow:inset 0 0 0 1px`)
      expect(drawn![2]).not.toContain("style")
    }
    expect(html).not.toMatch(/[^-]color:#(f1e05a|012456)/)
  })

  it("has a dot also when GitHub gives the language no color", () => {
    expect(renderToStaticMarkup(<LanguageDot language={{ name: "Fennec", color: null }} />)).toMatch(
      /background-color:(#|rgb|hsl)/
    )
  })
})
