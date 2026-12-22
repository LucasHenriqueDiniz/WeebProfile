import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { defaultStyle } from "../styles/default"
import { PluginManager } from "./manager"
import { PLUGINS_METADATA } from "./metadata"

/**
 * In fixed mode the card's text is a gray made to read on GitHub's two pages. On the theme's
 * surface, which is light on both, that gray fell to 3.5:1. A block that paints the surface
 * takes its text colors from `.default-on-surface` instead (theme-utils.test.ts checks them).
 */
const draw = async (name: string, options: Record<string, unknown> = {}) => {
  const plugin = PluginManager.getInstance().get(name)!
  const sections = PLUGINS_METADATA[name as "github"].sections.map((section) => section.id)
  const config = { ...plugin.config, enabled: true, sections, style: "default", size: "full", ...options } as never
  const data = await plugin.fetchData(config, true, undefined, true)
  return renderToStaticMarkup(plugin.render(config, data as never))
}

const PAINTS_SURFACE = /class="[^"]*\bbg-default-surface(?=[\s"])|background(-color)?:\s*var\(--default-color-surface\)/

describe("text on the theme's surface", () => {
  it.each([
    ["github_repo", {}],
    ["github", { code_habits_variant: "summary" }],
  ])("%s paints the surface only through the class that also sets the text", async (name, options) => {
    const html = await draw(name, options)

    expect(html).toContain("default-on-surface")
    // The dot at the end of the star goal's bar has no text in it
    expect(html.replace(/<div[^>]*rounded-full border-2 bg-default-surface[^>]*>/g, "")).not.toMatch(PAINTS_SURFACE)
  })

  it("lets a block that colors its own text keep it, like the gradient banner's white", () => {
    expect(defaultStyle.getCSS()).toMatch(/:where\(#svg-main \.default-on-surface\) \{\s*color:/)
  })
})
