import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"
import { PluginManager } from "../manager"
import type { GithubData } from "./types"

/**
 * Names longer than their place. The profile's name wrapped to as many lines as it needed
 * over a fixed height, and what is beside a repository's name fell to a second line, which drew
 * the stars 25 to 30px past the row's fixed height and the last ones out of the SVG.
 */

const plugin = PluginManager.getInstance().get("github")!
let mock: GithubData

type Style = "default" | "terminal"
type Size = "half" | "full"

beforeAll(async () => {
  const sections = ["profile", "top_repositories", "starred_repositories", "featured_repositories", "gists"]
  mock = (await plugin.fetchData({ ...plugin.config, sections }, true, undefined, true)) as never
})

const config = (section: string, style: Style, size: Size) =>
  ({ ...plugin.config, enabled: true, sections: [section], style, size }) as never

function profile(name: string, style: Style, size: Size) {
  const data = { ...mock, user: { ...mock.user, name } } as never
  const html = renderToStaticMarkup(plugin.render(config("profile", style, size), data) as never)
  return {
    height: plugin.calculateHeight(config("profile", style, size), data, size),
    nameClass: /<h2 class="([^"]*)"/.exec(html)?.[1] ?? "",
  }
}

const SHORT = "Maria Fernanda de Albuquerque Sá"
const TWO_LINES = "Maria Fernanda de Albuquerque Cavalcanti Lima Souza Pereira"
const EMOJI = "Maria Fernanda 🌸 de Albuquerque Cavalcanti 🎮 Lima Souza Pereira 👨‍👩‍👧 dos Santos 🚀"
const NO_SPACES = "M".repeat(20) + "abcdefghij".repeat(6)
const LONGEST = "Maria Fernanda de Albuquerque Cavalcanti ".repeat(6).trim()

describe("a long name in the GitHub profile", () => {
  // Drawn heights from Chrome 159, 22/12/2026
  it.each<[string, Size, number]>([
    [SHORT, "half", 119],
    [TWO_LINES, "half", 147],
    [EMOJI, "half", 147],
    [NO_SPACES, "half", 147],
    [LONGEST, "half", 147],
    // Fits: the family is one emoji wide, not three and two joiners
    ["Maria Fernanda Albuquerque Sá 👨‍👩‍👧", "half", 119],
    [SHORT, "full", 127],
    [TWO_LINES, "full", 127],
    [EMOJI, "full", 155],
    [NO_SPACES, "full", 155],
    [LONGEST, "full", 155],
  ])("%s in %s takes the %ipx it is drawn in", (name, size, drawn) => {
    expect(profile(name, "default", size).height).toBe(drawn)
  })

  it("clamps the name to the lines the height counted", () => {
    expect(profile(SHORT, "default", "half").nameClass).toContain("truncate")
    // break-words: without it a name with no spaces stays on one line and runs off the card
    for (const name of [TWO_LINES, EMOJI, NO_SPACES, LONGEST]) {
      expect(profile(name, "default", "half").nameClass).toContain("line-clamp-2 break-words")
    }
  })

  it("does not change the terminal, which draws the login", () => {
    expect(profile(LONGEST, "terminal", "half").height).toBe(profile(SHORT, "terminal", "half").height)
  })
})

describe("a long repository name", () => {
  it.each(["top_repositories", "starred_repositories", "featured_repositories", "gists"])(
    "shares one line with what is beside it in %s",
    (section) => {
      const name = `someone/${"a".repeat(100)}`
      const rename = <T extends object>(repo: T): T => ({ ...repo, name, nameWithOwner: name })
      const data = {
        ...mock,
        topRepositories: mock.topRepositories!.map(rename),
        starredRepositories: { ...mock.starredRepositories!, nodes: mock.starredRepositories!.nodes.map(rename) },
        featuredRepositories: mock.featuredRepositories!.map(rename),
        gists: { ...mock.gists!, nodes: mock.gists!.nodes.map(rename) },
      }
      const html = renderToStaticMarkup(plugin.render(config(section, "default", "half"), data as never) as never)
      // The owner may have a span of its own before the name
      const titles = [...html.matchAll(/<span class="([^"]*)"[^>]*>(?:<span[^>]*>someone\/<\/span>|someone\/)a+</g)]

      expect(titles.length).toBeGreaterThan(2)
      for (const [, title] of titles) expect(title).toContain("truncate")
      expect(html).not.toContain("flex-wrap")
    }
  )
})
