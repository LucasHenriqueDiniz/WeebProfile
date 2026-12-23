import React from "react"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { LastUpdatesAnime, LastUpdatesManga, MyAnimeListConfig } from "../types"
import { LastUpdates } from "./LastUpdates"

// As Jikan Edge sent them for a real profile (Amayacrab, 2026-11-17): a manga still
// running has no total.
const completed: LastUpdatesAnime = {
  title: "Ore dake Level Up na Ken Season 2",
  image: null,
  score: 6,
  status: "Completed",
  episodes_seen: 13,
  episodes_total: 13,
  date: "2026-04-14T21:21:00Z",
}
const readingNoTotal: LastUpdatesManga = {
  title: "The Shepherd Wizard",
  image: null,
  score: 5,
  status: "Reading",
  chapters_read: 41,
  chapters_total: null,
  date: "2026-10-22T05:43:00Z",
}
const completedNoTotal: LastUpdatesManga = { ...readingNoTotal, title: "Finished one-shot", status: "Completed" }

type Style = "default" | "terminal"
type ListStyle = MyAnimeListConfig["last_activity_list_style"]

function draw(style: Style, update: LastUpdatesAnime | LastUpdatesManga, listStyle?: ListStyle): string {
  const data = "episodes_total" in update ? { anime: [update], manga: [] } : { anime: [], manga: [update] }
  return renderToString(
    <LastUpdates
      data={data}
      config={{ last_activity_max: 5, last_activity_list_style: listStyle } as unknown as MyAnimeListConfig}
      style={style}
      size="half"
    />
  )
}

function render(style: Style, update: LastUpdatesAnime | LastUpdatesManga, listStyle?: ListStyle): string {
  return draw(style, update, listStyle)
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
}

describe("MyAnimeList activity progress", () => {
  it("terminal: progress with a total is its percentage", () => {
    expect(render("terminal", completed)).toContain("100 %")
    expect(render("terminal", completed)).toContain("13 / 13")
  })

  // Read 41 chapters of a manga with no total: the card said 0% over an empty bar.
  it("terminal: progress with no total is unknown, not 0%", () => {
    const text = render("terminal", readingNoTotal)
    expect(text).toContain("? %")
    expect(text).not.toContain("0 %")
    expect(text).toContain("41 / ?")
  })

  it("terminal: a completed entry is full even with no total", () => {
    expect(render("terminal", completedNoTotal)).toContain("100 %")
  })

  // The bar was drawn at 50% when there is no total, and its label said "50%", as if it were
  // the progress, then "41 / ?". It is where the person is that is known.
  it.each(["full", "compact"] as const)("default, %s: progress with no total is the chapter", (listStyle) => {
    const text = render("default", readingNoTotal, listStyle)
    expect(text).toMatch(/Reading · chapter 41 /)
    expect(text).not.toMatch(/%|\?/)
    expect(render("default", completed, listStyle)).toContain("Completed · 13 of 13")
  })

  it("draws the full list when the card has no list style saved", () => {
    expect(draw("default", completed)).toBe(draw("default", completed, "full"))
    expect(draw("default", completed)).not.toBe(draw("default", completed, "compact"))
  })

  // The card counts 0px for it, and the title was drawn past its end
  it.each(["default", "terminal"] as const)("draws nothing without an update to list, %s", (style) => {
    const config = { last_activity_hide_anime: true, last_activity_hide_manga: true } as MyAnimeListConfig
    const data = { anime: [completed], manga: [readingNoTotal] }
    expect(renderToString(<LastUpdates data={data} config={config} style={style} size="half" />)).toBe("")
  })

  it("compact: keeps the score and the day, on one line in the terminal", () => {
    expect(render("default", completed, "compact")).toMatch(/Season 2 Completed · 13 of 13 6 Apr 14 /)
    expect(render("terminal", readingNoTotal, "compact")).toContain("* The Shepherd Wizard Reading 41 / ?")
  })
})
