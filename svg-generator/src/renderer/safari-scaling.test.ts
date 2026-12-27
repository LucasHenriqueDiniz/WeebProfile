import { describe, expect, it } from "vitest"
import { normalizeConfig } from "../config/config-loader"
import { generateSvg } from "../generator/svg-generator"
import { safariScalingCss } from "./safari-scaling"

/** What the browsers draw with it is compared by `pnpm audit:scaling`, in CI. */
describe("the rule that reduces a card in Safari", () => {
  it.each(["half", "full"] as const)("comes in every card with the size of that card, %s", async (size) => {
    const plugins = { codewars: { enabled: true, sections: ["rank_honor"], username: "preview" } as never }
    const config = normalizeConfig({ style: "default", size, plugins, pluginsOrder: ["codewars"], dev: true })
    const { svg, width, height } = await generateSvg(config)
    const rule = safariScalingCss(width, height)

    expect(svg).toContain(`<style>${rule}</style>`)
    // After the styles that size the same elements: at the same weight, the last one is used.
    expect(svg.indexOf(rule)).toBeGreaterThan(svg.lastIndexOf("#svg-main foreignObject"))
  })

  // `container-type` on the root took the size of the file away from the <img> (issue #221).
  it("leaves the size of the image to the file", () => {
    expect(safariScalingCss(830, 568)).not.toMatch(/container|cqw/)
  })

  // Chrome learned `margin-trim`, which used to be the only condition (issue #199).
  it("asks for something that only WebKit has", () => {
    expect(safariScalingCss(830, 568)).toMatch(/^@supports \(margin-trim: block\) and \(-webkit-nbsp-mode: space\) \{/)
  })

  it("carries no character that XML refuses inside a <style>", () => {
    expect(safariScalingCss(830, 568)).not.toMatch(/[<&]/)
  })
})
