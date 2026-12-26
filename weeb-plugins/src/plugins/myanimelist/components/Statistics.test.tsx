import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { MyAnimeListConfig, MyAnimeListData } from "../types"
import { Statistics } from "./Statistics"

type Numbers = Record<string, number | null>

const ANIME: Numbers = {
  mean_score: 6.37,
  days_watched: 65.8,
  episodes_watched: 3789,
  total_entries: 360,
  watching: 2,
  completed: 273,
  on_hold: 8,
  dropped: 39,
  plan_to_watch: 38,
  rewatched: 4,
}
const MANGA: Numbers = {
  mean_score: 6.45,
  days_read: 106.1,
  chapters_read: 15074,
  volumes_read: 900,
  total_entries: 243,
  reading: 31,
  completed: 61,
  on_hold: 44,
  dropped: 85,
  plan_to_read: 22,
  reread: 1,
}

/** The big numbers of each block, without the statuses under them. */
const bigNumbers = (anime: Numbers, manga: Numbers) => {
  const data = {
    anime: { ...ANIME, ...anime },
    manga: { ...MANGA, ...manga },
  } as unknown as MyAnimeListData["statistics"]
  const html = renderToStaticMarkup(
    <Statistics data={data} config={{} as MyAnimeListConfig} style="default" size="half" />
  )
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
  return [...text.matchAll(/(?:Anime|Manga) Statistics (.*?) (?:Watching|Reading)/g)].map((match) => match[1])
}

describe("Statistics in the default style", () => {
  it("shows four numbers of each list", () => {
    expect(bigNumbers({}, {})).toEqual([
      "6.37 mean score 65.8 days 3.8K episodes 360 entries",
      "6.45 mean score 106.1 days 15.1K chapters 900 volumes",
    ])
  })

  it("leaves out the numbers the API does not have instead of drawing a dash", () => {
    expect(bigNumbers({ days_watched: null }, { days_read: null, volumes_read: null })).toEqual([
      "6.37 mean score 3.8K episodes 360 entries",
      "6.45 mean score 15.1K chapters 243 entries",
    ])
  })
})
