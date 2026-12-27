import React from "react"
import { IoStatsChartOutline } from "react-icons/io5"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { emojiStatus } from "../../../utils/emoji"
import { abbreviateNumber, nounFor } from "../../../utils/number"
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
  const totalDays = sumKnown([anime.days_watched, manga.days_read])
  // MyAnimeList stopped serving the profile page to servers, and the lists that answer in its
  // place have no days: the size of the lists stands in, which they always have.
  const totalEntries = displayNumber(sumKnown([anime.total_entries, manga.total_entries]))
  const first =
    totalDays === null
      ? {
          value: totalEntries,
          label: nounFor(totalEntries, "entry", "entries"),
          emoji: "total_entries",
          terminalLabel: "Total Entries",
        }
      : { value: totalDays.toFixed(1), label: "days", emoji: "days_wasted", terminalLabel: "Days Wasted" }
  const totalMeanScore = meanOfKnown([anime, manga])?.toFixed(2) ?? "—"
  const chaptersRead = displayNumber(manga.chapters_read)
  const episodesWatched = displayNumber(anime.episodes_watched)

  return (
    <section id="mal-simple-statistics">
      <RenderBasedOnStyle
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <div style={{ marginTop: 6 }}>
              <BigStats
                items={[
                  { value: first.value, label: first.label },
                  { value: totalMeanScore, label: "mean score" },
                  { value: episodesWatched, label: nounFor(episodesWatched, "episode") },
                  { value: chaptersRead, label: nounFor(chaptersRead, "chapter") },
                ]}
              />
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
              title={`${emojiStatus(first.emoji, hideTerminalEmojis)} ${first.terminalLabel}`}
              value={first.value}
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
