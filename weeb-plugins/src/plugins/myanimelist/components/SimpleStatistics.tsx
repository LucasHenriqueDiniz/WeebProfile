import React from "react"
import { FaBookOpen, FaCalendar, FaStar, FaVideo } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { Stat } from "../../../templates/Default/DefaultStatRow"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { emojiStatus } from "../../../utils/emoji"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { MyAnimeListConfig, MyAnimeListData } from "../types"

interface SimpleStatisticsProps {
  data: MyAnimeListData["statistics"]
  config: MyAnimeListConfig
  style: "default" | "terminal"
  size: "half" | "full"
  hideTerminalEmojis?: boolean
}

const displayNumber = (value: number | null) => (value === null ? "—" : abbreviateNumber(value))

/** The sum of the numbers the API sent, or null when it sent none of them. */
function sumKnown(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value !== null)
  return known.length > 0 ? known.reduce((sum, value) => sum + value, 0) : null
}

/** The mean score of anime and manga together, each weighed by its entries. Null without any.
 *  A mean of 0 is a list with nothing scored: scores go from 1 to 10. */
function meanOfKnown(lists: Array<{ mean_score: number | null; total_entries: number | null }>): number | null {
  let score = 0
  let entries = 0
  for (const { mean_score, total_entries } of lists) {
    if (!mean_score || total_entries === null) continue
    score += mean_score * total_entries
    entries += total_entries
  }
  return entries > 0 ? score / entries : null
}

export function SimpleStatistics({
  data,
  config,
  style,
  hideTerminalEmojis = false,
}: SimpleStatisticsProps): React.ReactElement {
  if (!data || !data.anime || !data.manga) {
    return <></>
  }

  const title = config.statistics_simple_title || "Anime & Manga Statistics"
  const hideTitle = config.statistics_simple_hide_title || false

  const { anime, manga } = data
  const totalDays = sumKnown([anime.days_watched, manga.days_read])?.toFixed(1) ?? "—"
  const totalMeanScore = meanOfKnown([anime, manga])?.toFixed(2) ?? "—"
  const chaptersRead = displayNumber(manga.chapters_read)
  const episodesWatched = displayNumber(anime.episodes_watched)

  return (
    <section id="mal-simple-statistics">
      <RenderBasedOnStyle
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <div className="flex flex-row mt-2 items-center h-full">
              <ul className="flex half:flex-col gap-1 w-full">
                <Stat
                  key="days-wasted"
                  title="Days Wasted"
                  value={totalDays}
                  strong
                  icon={<FaCalendar className="text-default-highlight" />}
                />
                <Stat
                  key="mean-score"
                  title="Mean Score"
                  value={totalMeanScore}
                  strong
                  icon={<FaStar className="text-default-highlight" />}
                />
              </ul>
              <ul className="flex half:flex-col gap-1 w-full">
                <Stat
                  key="chapters-read"
                  title="CH's Read"
                  value={chaptersRead}
                  strong
                  icon={<FaBookOpen className="text-default-highlight" />}
                  smallInHalf
                />
                <Stat
                  key="episodes-watched"
                  title="EP's Watched"
                  value={episodesWatched}
                  strong
                  icon={<FaVideo className="text-default-highlight" />}
                  smallInHalf
                />
              </ul>
            </div>
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "mal",
                section: "simple-statistics",
                type: "all",
              })}
            />
            <TerminalLineWithDots
              title={`${emojiStatus("days_wasted", hideTerminalEmojis)} Days Wasted`}
              value={totalDays}
            />
            <TerminalLineWithDots
              title={`${emojiStatus("mean_score", hideTerminalEmojis)} Mean Score`}
              value={totalMeanScore}
            />
            <TerminalLineWithDots
              title={`${emojiStatus("chapters_read", hideTerminalEmojis)} Chapters Read`}
              value={chaptersRead}
            />
            <TerminalLineWithDots
              title={`${emojiStatus("episodes_watched", hideTerminalEmojis)} Episodes Watched`}
              value={episodesWatched}
            />
          </>
        }
        style={style}
      />
    </section>
  )
}
