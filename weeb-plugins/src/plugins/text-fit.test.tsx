import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { DefaultGrid } from "../templates/Default/DefaultGrid"
import { TerminalGrid } from "../templates/Terminal/TerminalGrid"
import { TerminalHorizontalMultipleItemsBar } from "../templates/Terminal/TerminalHorizontalMultipleItemsBar"
import { TerminalLineWithDots } from "../templates/Terminal/TerminalLineWithDots"
import { PluginManager } from "./manager"

/**
 * Text that ran out of its card, or into nothing, with real names in it. Found on 23/12/2026
 * by measuring every section in Chrome with long names, missing data and big numbers
 * (`pnpm --filter @weeb/svg-generator audit:text`).
 */

type Data = Record<string, any>

async function draw(
  pluginName: string,
  section: string,
  style: "default" | "terminal",
  change: (data: Data) => void = () => {}
): Promise<string> {
  const plugin = PluginManager.getInstance().get(pluginName)!
  const config = { ...plugin.config, enabled: true, sections: [section], style, size: "half", username: "x" } as never
  const data = structuredClone(await plugin.fetchData(config, true, {}, true)) as Data
  change(data)
  return renderToStaticMarkup(plugin.render(config, data as never))
}

describe("long text gives way before the card's edge", () => {
  it("cuts a dotted line's title, never its value", () => {
    const html = renderToStaticMarkup(<TerminalLineWithDots title={"a title ".repeat(20)} value="184 ♥" />)
    const [title, , value] = [...html.matchAll(/<span class="([^"]*)"/g)].map((match) => match[1]!)
    expect(title).toContain("min-w-0")
    expect(title).not.toContain("flex-shrink-0")
    expect(value).toContain("flex-shrink-0")
  })

  it("cuts the value beside a short label, never the label", () => {
    const html = renderToStaticMarkup(
      <TerminalLineWithDots title="Favorite Game" value={"The Elder Scrolls ".repeat(5)} />
    )
    const [label, , value] = [...html.matchAll(/<span class="([^"]*)"/g)].map((match) => match[1]!)
    expect(label).toContain("flex-shrink-0")
    expect(value).toContain("min-w-0")
  })

  it("keeps a repository's numbers beside a long name", async () => {
    const html = await draw("github_repo", "overview", "terminal", (data) => {
      data.nameWithOwner = "antoinebou12/yugioh-tournament-deck-builder"
    })
    expect(html).toMatch(/truncate min-w-0">antoinebou12/)
    expect(html).toMatch(/text-terminal-muted flex-shrink-0">★/)
  })

  it("gives a terminal table's values the room they need", () => {
    const row = { title: "weebprofile/tavern-sim-test", subtitle: "commits", value: "163 contributions" }
    expect(renderToStaticMarkup(<TerminalGrid data={[row]} />)).toContain("fit-content(50%)")
    expect(renderToStaticMarkup(<TerminalGrid data={[{ ...row, subtitle: undefined }]} />)).toContain(
      "fit-content(70%)"
    )
  })

  it("draws every item of a terminal bar at its share of the line", () => {
    const html = renderToStaticMarkup(
      <TerminalHorizontalMultipleItemsBar items={[{ value: 97 }, { value: 0 }, { value: 3 }]} />
    )
    expect([...html.matchAll(/width:([\d.]+)%/g)].map((match) => match[1])).toEqual(["97", "3"])
  })

  it("lets a tile's title shrink to its image", () => {
    const html = renderToStaticMarkup(
      <DefaultGrid data={[{ title: "The Sims 3 (Original Soundtrack)", value: "1" }]} />
    )
    expect(html).toContain("flex flex-col min-w-0")
  })

  it("keeps a sponsor's tier and a license's name on their one line", async () => {
    const sponsors = await draw("github", "sponsors", "default")
    expect(sponsors).toMatch(/text-xs text-default-muted truncate[^>]*>Tier 1/)
    expect(await draw("github", "favorite_license", "default")).toMatch(/text-lg truncate[^>]*>MIT License/)
  })
})

describe("what a card says", () => {
  it.each(["default", "terminal"] as const)("does not print a 0 for no organizations, %s", async (style) => {
    const html = await draw("github", "introduction", style, (data) => {
      data.activity.organizations = 0
    })
    expect(html).not.toMatch(/>0</)
    expect(html).not.toContain("organization")
  })

  it("names a manga bar's statuses as MyAnimeList does", async () => {
    const html = await draw("myanimelist", "manga_bar", "terminal")
    expect(html).toContain("██ Reading")
    expect(html).toContain("██ Plan to Read")
    expect(html).not.toContain("Watch")
  })

  it("puts something in every column of the people table", async () => {
    const followers = await draw("github", "people", "terminal")
    expect(followers).toContain("Login")
    expect(followers).not.toContain("Contributions")
  })

  it.each([
    ["github", "favorite_languages"],
    ["wakatime", "languages"],
  ])("writes a language in the terminal's color, its own on the block, %s", async (plugin, section) => {
    const html = await draw(plugin, section, "terminal")
    expect(html).toMatch(/color:var\(--terminal-color-default\)"><span style="color:#[0-9a-fA-F]{6}">██<\/span> /)
  })
})
