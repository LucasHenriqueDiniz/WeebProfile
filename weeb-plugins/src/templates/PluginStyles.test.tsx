import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { fixedDarkPageText } from "../themes/themes"
import { PluginStyles } from "./PluginStyles"

type Props = Partial<React.ComponentProps<typeof PluginStyles>>

const draw = (props: Props = {}) =>
  renderToStaticMarkup(
    <PluginStyles style="default" {...props}>
      text
    </PluginStyles>
  )
const css = (html: string) => /<style>(.*?)<\/style>/.exec(html)?.[1] ?? ""
const inline = (html: string) => /<div class="[a-z]+-container"[^>]* style="([^"]*)"/.exec(html)![1]!

describe("the text of a fixed card on a dark page", () => {
  it("changes by media query, over the theme that stays inline", () => {
    const card = draw({ defaultTheme: "purple" })

    expect(css(card)).toContain("@media (prefers-color-scheme: dark)")
    expect(css(card)).toContain(`--default-color-default: ${fixedDarkPageText["--default-color-default"]} !important;`)
    expect(inline(card)).toContain("--default-color-highlight:#8957E5")
    expect(inline(card)).toContain("--default-color-default:#717e8a")
  })

  it("points the rule at its own container", () => {
    const card = draw()
    const scope = /data-theme-scope="([^"]+)"/.exec(card)?.[1]

    expect(scope).toBeTruthy()
    expect(css(card)).toContain(`:where([data-theme-scope=&quot;${scope}&quot;])`)
  })

  it("is drawn right away in a preview that knows the page, with no media query", () => {
    const dark = draw({ colorVariant: "dark" })
    const light = draw({ colorVariant: "light" })

    expect(css(dark) + css(light)).toBe("")
    expect(inline(dark)).toContain(`--default-color-default:${fixedDarkPageText["--default-color-default"]}`)
    expect(inline(light)).toBe(inline(draw()))
  })

  it.each([
    ["a terminal card", { style: "terminal" }],
    ["a custom theme", { defaultTheme: "custom", customThemeColors: { "--default-color-default": "#123456" } }],
  ] as [string, Props][])("does not touch %s", (_, props) => {
    const card = draw(props)

    expect(css(card)).toBe("")
    expect(card).not.toContain("data-theme-scope")
    expect(inline(draw({ ...props, colorVariant: "dark" }))).toBe(inline(card))
  })
})
