import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { codeforcesPlugin } from "../index"
import { tierOf } from "./RatingRank"

const draw = (section: string, data: object) =>
  renderToStaticMarkup(
    codeforcesPlugin.render({ enabled: true, sections: [section], style: "default" } as never, data as never) as never
  )

describe("the ladder of Codeforces titles", () => {
  it.each([
    ["Newbie", 900, 0],
    ["candidate master", 1950, 4],
    ["Master", 2150, 5],
    ["Grandmaster", 2450, 6],
    // A title of its own, past 4000
    ["tourist", 4009, 7],
    ["someone", 1450, 2],
    ["Unrated", 0, -1],
  ])("%s, rated %i, is on step %i", (rank, rating, step) => {
    expect(tierOf(rank, rating)).toBe(step)
  })

  it("fills no step for who was never rated", () => {
    const html = draw("rating_rank", { rating: 0, rank: "Unrated" })
    expect(html).toContain("Unrated")
    expect(html).not.toContain("opacity:1")
  })
})

describe("the verdict of a submission", () => {
  const submission = (verdict: string) => ({ recentSubmissions: [{ problem: "4A - Watermelon", verdict, date: "" }] })

  it("tells a runtime error from a time limit", () => {
    expect(draw("recent_submissions", submission("Runtime Error"))).toContain("#8e6bd8")
    expect(draw("recent_submissions", submission("Time Limit Exceeded"))).toContain("#d98a00")
  })
})
