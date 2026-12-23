import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { MyAnimeListConfig, MyAnimeListData } from "../types"
import { SimpleStatistics } from "./SimpleStatistics"

/** The API may leave a number out. It used to count as 0, or break the card. */
type Numbers = Record<string, number | null>

const draw = (style: "default" | "terminal", anime: Numbers, manga: Numbers) => {
  const data = {
    anime: { days_watched: 65.8, mean_score: 8, total_entries: 30, episodes_watched: 1200, ...anime },
    manga: { days_read: 10.4, mean_score: 6, total_entries: 10, chapters_read: 900, ...manga },
  } as unknown as MyAnimeListData["statistics"]
  const html = renderToStaticMarkup(
    <SimpleStatistics data={data} config={{} as MyAnimeListConfig} style={style} size="half" hideTerminalEmojis />
  )
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
}

describe.each(["default", "terminal"] as const)("Simple Statistics in the %s style", (style) => {
  // The default style puts the number over its label, the terminal one after it
  const stat = (label: string, value: string) => (style === "default" ? `${value} ${label}` : `${label} ${value}`)

  it("adds anime and manga up", () => {
    const text = draw(style, {}, {})

    expect(text).toContain(stat("Days Wasted", "76.2"))
    expect(text).toContain(stat("Mean Score", "7.50")) // (8 * 30 + 6 * 10) / 40
  })

  it("shows a dash when the API sends neither number of days", () => {
    const text = draw(style, { days_watched: null }, { days_read: null })

    expect(text).toContain(stat("Days Wasted", "—"))
    expect(text).not.toContain("0.0")
  })

  it("counts the days it has when only one is missing", () => {
    expect(draw(style, {}, { days_read: null })).toContain(stat("Days Wasted", "65.8"))
  })

  it("shows a dash as the mean score of an account with no entries", () => {
    const text = draw(style, { mean_score: 0, total_entries: 0 }, { mean_score: 0, total_entries: 0 })

    expect(text).toContain(stat("Mean Score", "—"))
    expect(text).not.toContain("NaN")
  })

  it("leaves a list without a score out of the mean", () => {
    expect(draw(style, {}, { mean_score: null })).toContain(stat("Mean Score", "8.00"))
    // What the API sends for entries that were never scored
    expect(draw(style, {}, { mean_score: 0 })).toContain(stat("Mean Score", "8.00"))
  })

  it("shows a dash for episodes and chapters the API leaves out", () => {
    const text = draw(style, { episodes_watched: null }, { chapters_read: null })

    expect(text.match(/—/g)).toHaveLength(2)
  })
})
