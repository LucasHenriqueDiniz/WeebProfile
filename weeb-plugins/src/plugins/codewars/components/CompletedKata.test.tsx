import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { PluginManager } from "../../manager"

/**
 * The kyu was written in the color Codewars gives it. Once every kata had its real kyu, "6 kyu"
 * came out white on a light card, and 5, 7 and 8 kyu almost.
 */

const KYU = [8, 7, 6, 5, 4, 3, 2, 1].map((kyu) => `${kyu} kyu`)

const draw = (style: "default" | "terminal") => {
  const config = { enabled: true, sections: ["completed_kata"], completed_kata_max: 8, style, size: "half" }
  const completedKata = KYU.map((difficulty) => ({ name: `A kata of ${difficulty}`, difficulty, completedAt: "" }))
  const plugin = PluginManager.getInstance().get("codewars")!
  return renderToStaticMarkup(
    plugin.render({ ...config, nonEssential: config } as never, { completedKata, languages: {} } as never)
  )
}

describe("Codewars completed kata", () => {
  it.each(["default", "terminal"] as const)("writes the kyu in the color of the theme, in the %s style", (style) => {
    const html = draw(style)
    for (const kyu of KYU) {
      // The element with the text, past the dot
      const attributes = new RegExp(`<\\w+([^>]*)>(?:<span[^>]*></span>)?${kyu}<`).exec(html)?.[1]
      expect(attributes).toBeDefined()
      expect(attributes).not.toContain("style=")
    }
  })

  it("keeps the color of the kyu in a dot, with a border for the white one", () => {
    const dots = [...draw("default").matchAll(/background-color:(#\w+);border:1px solid currentColor"><\/span>(\d)/g)]
    expect(dots.map(([, color, kyu]) => `${kyu} ${color}`)).toEqual([
      "8 #E6E6E6",
      "7 #E6E6E6",
      "6 #ECB613",
      "5 #ECB613",
      "4 #3C7EBB",
      "3 #3C7EBB",
      "2 #866CC7",
      "1 #866CC7",
    ])
  })
})
