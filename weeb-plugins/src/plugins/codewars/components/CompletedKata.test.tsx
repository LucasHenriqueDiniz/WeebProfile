import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { PluginManager } from "../../manager"

/**
 * The kyu was written in the color Codewars gives it. Once every kata had its real kyu, "6 kyu"
 * came out white on a light card, and 5, 7 and 8 kyu almost.
 */

const KYU = [8, 7, 6, 5, 4, 3, 2, 1].map((kyu) => `${kyu} kyu`)

const draw = (style: "default" | "terminal", difficulties: Array<string | null> = KYU) => {
  const config = { enabled: true, sections: ["completed_kata"], completed_kata_max: 8, style, size: "half" }
  const completedKata = difficulties.map((difficulty) => ({
    name: `A kata of ${difficulty}`,
    difficulty,
    completedAt: "",
  }))
  const plugin = PluginManager.getInstance().get("codewars")!
  return renderToStaticMarkup(
    plugin.render({ ...config, nonEssential: config } as never, { completedKata, languages: {} } as never)
  )
}

describe("Codewars completed kata", () => {
  it.each(["default", "terminal"] as const)("writes the kyu in the color of the theme, in the %s style", (style) => {
    const html = draw(style)
    for (const kyu of KYU) expect(html).toContain(kyu)
    expect(html).not.toMatch(/[";]color:#/)
  })

  it("keeps the place of the badge for a kata still in beta, unless every kata is", () => {
    const leads = (kyu: Array<string | null>) =>
      draw("default", kyu).match(/<span class="inline-flex items-center flex-shrink-0"/g) ?? []
    expect(leads(["6 kyu", null])).toHaveLength(2)
    expect(leads([null, null])).toHaveLength(0)
  })

  // Codewars' own white, for 8 and 7 kyu, would be a badge nobody sees on a light page
  it("keeps the color of the kyu in the outline of its badge, gray for the white ones", () => {
    const badges = [...draw("default").matchAll(/stroke="(#\w+)"[^>]*><\/path><\/svg><span[^>]*>(\d) kyu</g)]
    expect(badges.map(([, color, kyu]) => `${kyu} ${color}`)).toEqual([
      "8 #8b949e",
      "7 #8b949e",
      "6 #c99700",
      "5 #c99700",
      "4 #3c7ebb",
      "3 #3c7ebb",
      "2 #866cc7",
      "1 #866cc7",
    ])
  })
})
