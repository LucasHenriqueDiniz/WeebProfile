import React from "react"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { codeforcesPlugin } from "../index"
import type { CodeforcesConfig, CodeforcesData } from "../types"
import { ProblemsSolved } from "./ProblemsSolved"

const config = (style: "default" | "terminal") =>
  ({ enabled: true, sections: ["problems_solved"], username: "tourist", style }) as unknown as CodeforcesConfig

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I+", "Other"]

/** A breakdown with `groups` difficulties of 1,234 problems each. */
function byDifficulty(groups: number): Record<string, number> {
  return Object.fromEntries(GROUPS.slice(0, groups).map((group) => [group, 1234]))
}

function data(groups: number): CodeforcesData {
  const breakdown = byDifficulty(groups)
  return {
    rating: 3408,
    rank: "legendary grandmaster",
    contestsCount: 0,
    problemsSolved: { total: Object.values(breakdown).reduce((a, b) => a + b, 0), byDifficulty: breakdown },
    recentSubmissions: [],
  }
}

const textOf = (element: React.ReactElement) =>
  renderToString(element)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")

describe("Codeforces problems_solved height", () => {
  // Each value is where the section ends in Chromium, rendered by generateSvg from
  // a fake Codeforces API with that many difficulties (2026-11-16). The terminal
  // formula used to add 25px per difficulty against 20px rendered: 42px of empty
  // terminal under tourist's nine, and 3px cut off a card with none. Terminal values
  // leave out the 32px header, which generateSvg adds once per SVG. The default style draws
  // a chart, as tall with ten difficulties as with none; the title's gap is 10px in half, 12 in full.
  it.each([
    ["default", "half", 0, 122],
    ["default", "half", 5, 122],
    ["default", "half", 9, 122],
    ["default", "half", 10, 122],
    ["default", "full", 0, 124],
    ["default", "full", 9, 124],
    ["default", "full", 10, 124],
    ["terminal", "half", 0, 44],
    ["terminal", "half", 5, 144],
    ["terminal", "half", 9, 224],
    ["terminal", "full", 10, 244],
  ] as const)("%s %s with %i difficulties is %ipx", (style, size, groups, height) => {
    expect(codeforcesPlugin.calculateHeight(config(style), data(groups) as never, size)).toBe(height)
  })

  // calculateHeight gives the chart one fixed height: a tenth difficulty adds a column, not a row.
  it("draws one column per difficulty", () => {
    const text = textOf(
      <ProblemsSolved total={1234} byDifficulty={byDifficulty(9)} config={config("default")} size="half" />
    )

    expect(text.match(/1,234/g)).toHaveLength(10)
    for (const group of GROUPS.slice(0, 9)) expect(text).toContain(` ${group} `)
  })
})

describe("Codeforces problems_solved numbers", () => {
  it.each(["default", "terminal"] as const)(
    "%s: exact total and difficulties, so the difficulties add up to the total",
    (style) => {
      const text = textOf(
        <ProblemsSolved total={3060} byDifficulty={{ A: 1234, B: 1826 }} config={config(style)} style={style} />
      )

      expect(text).toContain("3,060")
      expect(text).toContain("1,234")
      expect(text).toContain("1,826")
      expect(text).not.toMatch(/\d\.\dK/)
      expect(text).not.toContain("3,060+")
    }
  )

  it.each(["default", "terminal"] as const)("%s: a capped history reads as a lower bound", (style) => {
    const text = textOf(
      <ProblemsSolved total={20000} byDifficulty={{ A: 20000 }} capped config={config(style)} style={style} />
    )

    expect(text).toContain("20,000+")
  })
})
