import React from "react"
import { FaQuestionCircle } from "react-icons/fa"
import { FaCircleCheck, FaCirclePause, FaCirclePlay, FaCircleXmark } from "react-icons/fa6"
import { IoStatsChartOutline } from "react-icons/io5"
import { RiRestartFill } from "react-icons/ri"
import { BigStats, BIG_STATS_HEIGHT, type BigStat } from "../../../templates/Default/BigStats"
import { StatPairs, statPairsHeight, type StatPair } from "../../../templates/Default/StatPairs"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import type { GridItemProps } from "../../../templates/types"
import { emojiStatus } from "../../../utils/emoji"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { MyAnimeListConfig, MyAnimeListData } from "../types"

interface StatisticsProps {
  data: MyAnimeListData["statistics"]
  config: MyAnimeListConfig
  style: "default" | "terminal"
  size: "half" | "full"
  hideTerminalEmojis?: boolean
}

const STATISTICS_INNER_GAP = 10
export const STATISTICS_BLOCK_GAP = 14
/** One block of the default style without its title: four big numbers, then the statuses. */
export const STATISTICS_BLOCK_HEIGHT =
  STATISTICS_INNER_GAP - 4 + BIG_STATS_HEIGHT + STATISTICS_INNER_GAP + statPairsHeight(6, 2)

const STATUS_ICONS = [
  <FaCirclePlay key="current" className="fill-mal-watching" />,
  <FaCircleCheck key="completed" className="fill-mal-completed" />,
  <FaCirclePause key="on-hold" className="fill-mal-on-hold" />,
  <FaCircleXmark key="dropped" className="fill-mal-dropped" />,
  <FaQuestionCircle key="planned" className="fill-mal-plan-to-watch" />,
  <RiRestartFill key="again" size={16} />,
]

/** The five statuses with MyAnimeList's colors, and how many were seen again. */
function statusRows(rows: Array<[number | null, string]>): StatPair[] {
  return rows.map(([value, label], index) => ({
    icon: STATUS_ICONS[index],
    label,
    value: value === null ? "—" : value.toLocaleString("en-US"),
  }))
}

/**
 * The first four numbers the API sent. The days and the volumes come only from the profile
 * page, which MyAnimeList stopped serving to servers: a dash in 26px said the card was broken.
 */
type NumberLabel = string | [one: string, many: string]

function bigNumbers(numbers: Array<[number | null, NumberLabel, (value: number | null) => string]>): BigStat[] {
  const known = numbers.filter(([value]) => value !== null)
  return (known.length > 0 ? known : numbers).slice(0, 4).map(([value, label, display]) => {
    const shown = display(value)
    return { value: shown, label: typeof label === "string" ? label : nounFor(shown, ...label) }
  })
}

export function Statistics({
  data,
  config,
  style,
  size,
  hideTerminalEmojis = false,
}: StatisticsProps): React.ReactElement {
  if (!data || !data.anime || !data.manga) {
    return <></>
  }

  const animeStatistics = data.anime
  const mangaStatistics = data.manga
  const displayNumber = (value: number | null) => (value === null ? "—" : abbreviateNumber(value))
  const displayPlainNumber = (value: number | null) => (value === null ? "—" : value.toString())

  const hideTitle = config.statistics_hide_title ?? false
  const statisticsMedia = config.statistics_media ?? "both"
  const mangaTitle = config.statistics_manga_title ?? "Manga Statistics"
  const animeTitle = config.statistics_anime_title ?? "Anime Statistics"

  // Determinar o que mostrar baseado em media type
  const showAnime = statisticsMedia === "both" || statisticsMedia === "anime"
  const showManga = statisticsMedia === "both" || statisticsMedia === "manga"

  const animeDataAsGridItemProps: GridItemProps[] = [
    {
      title: emojiStatus("Mean Score", hideTerminalEmojis) + " Mean Score",
      value: displayPlainNumber(animeStatistics.mean_score),
    },
    {
      title: emojiStatus("Total Days", hideTerminalEmojis) + " Total Days",
      value: displayPlainNumber(animeStatistics.days_watched),
    },
    {
      title: emojiStatus("Total Entries", hideTerminalEmojis) + " Total Entries",
      value: displayNumber(animeStatistics.total_entries),
    },
    {
      title: emojiStatus("Rewatched", hideTerminalEmojis) + " Rewatched",
      value: displayNumber(animeStatistics.rewatched),
    },
    {
      title: emojiStatus("Episodes Watched", hideTerminalEmojis) + " Episodes Watched",
      value: displayNumber(animeStatistics.episodes_watched),
    },
    {
      title: emojiStatus("Watching", hideTerminalEmojis) + " Watching",
      value: displayNumber(animeStatistics.watching),
    },
    {
      title: emojiStatus("Completed", hideTerminalEmojis) + " Completed",
      value: displayNumber(animeStatistics.completed),
    },
    {
      title: emojiStatus("On Hold", hideTerminalEmojis) + " On Hold",
      value: displayNumber(animeStatistics.on_hold),
    },
    {
      title: emojiStatus("Dropped", hideTerminalEmojis) + " Dropped",
      value: displayNumber(animeStatistics.dropped),
    },
    {
      title: emojiStatus("Plan to Watch", hideTerminalEmojis) + " Plan to Watch",
      value: displayNumber(animeStatistics.plan_to_watch),
    },
  ]

  const mangaDataAsGridItemProps: GridItemProps[] = [
    {
      title: emojiStatus("Mean Score", hideTerminalEmojis) + " Mean Score",
      value: displayPlainNumber(mangaStatistics.mean_score),
    },
    {
      title: emojiStatus("Total Days", hideTerminalEmojis) + " Total Days",
      value: displayPlainNumber(mangaStatistics.days_read),
    },
    {
      title: emojiStatus("Total Entries", hideTerminalEmojis) + " Total Entries",
      value: displayNumber(mangaStatistics.total_entries),
    },
    {
      title: emojiStatus("Reread", hideTerminalEmojis) + " Reread",
      value: displayNumber(mangaStatistics.reread),
    },
    {
      title: emojiStatus("Chapters Read", hideTerminalEmojis) + " Chapters Read",
      value: displayNumber(mangaStatistics.chapters_read),
    },
    {
      title: emojiStatus("Volumes Read", hideTerminalEmojis) + " Volumes Read",
      value: displayNumber(mangaStatistics.volumes_read),
    },
    {
      title: emojiStatus("Reading", hideTerminalEmojis) + " Reading",
      value: displayNumber(mangaStatistics.reading),
    },
    {
      title: emojiStatus("Completed", hideTerminalEmojis) + " Completed",
      value: displayNumber(mangaStatistics.completed),
    },
    {
      title: emojiStatus("On Hold", hideTerminalEmojis) + " On Hold",
      value: displayNumber(mangaStatistics.on_hold),
    },
    {
      title: emojiStatus("Dropped", hideTerminalEmojis) + " Dropped",
      value: displayNumber(mangaStatistics.dropped),
    },
    {
      title: emojiStatus("Plan to Read", hideTerminalEmojis) + " Plan to Read",
      value: displayNumber(mangaStatistics.plan_to_read),
    },
  ]

  const blocks = [
    ...(showAnime
      ? [
          {
            title: animeTitle,
            numbers: bigNumbers([
              [animeStatistics.mean_score, "mean score", displayPlainNumber],
              [animeStatistics.days_watched, ["day", "days"], displayPlainNumber],
              [animeStatistics.episodes_watched, ["episode", "episodes"], displayNumber],
              [animeStatistics.total_entries, ["entry", "entries"], displayNumber],
            ]),
            rows: statusRows([
              [animeStatistics.watching, "Watching"],
              [animeStatistics.completed, "Completed"],
              [animeStatistics.on_hold, "On hold"],
              [animeStatistics.dropped, "Dropped"],
              [animeStatistics.plan_to_watch, "Plan to watch"],
              [animeStatistics.rewatched, "Rewatched"],
            ]),
          },
        ]
      : []),
    ...(showManga
      ? [
          {
            title: mangaTitle,
            numbers: bigNumbers([
              [mangaStatistics.mean_score, "mean score", displayPlainNumber],
              [mangaStatistics.days_read, ["day", "days"], displayPlainNumber],
              [mangaStatistics.chapters_read, ["chapter", "chapters"], displayNumber],
              [mangaStatistics.volumes_read, ["volume", "volumes"], displayNumber],
              [mangaStatistics.total_entries, ["entry", "entries"], displayNumber],
            ]),
            rows: statusRows([
              [mangaStatistics.reading, "Reading"],
              [mangaStatistics.completed, "Completed"],
              [mangaStatistics.on_hold, "On hold"],
              [mangaStatistics.dropped, "Dropped"],
              [mangaStatistics.plan_to_read, "Plan to read"],
              [mangaStatistics.reread, "Reread"],
            ]),
          },
        ]
      : []),
  ]

  const DefaultStatistics = () => (
    <div className="w-full flex half:flex-col p-0 m-0" style={{ gap: size === "half" ? STATISTICS_BLOCK_GAP : 32 }}>
      {blocks.map((block) => (
        <div key={block.title} className="flex flex-col flex-1 min-w-0">
          {!hideTitle && <DefaultTitle icon={<IoStatsChartOutline />} title={block.title} />}
          <div style={{ marginTop: STATISTICS_INNER_GAP - 4 }}>
            <BigStats items={block.numbers} />
          </div>
          <div style={{ marginTop: STATISTICS_INNER_GAP }}>
            <StatPairs items={block.rows} columns={2} />
          </div>
        </div>
      ))}
    </div>
  )

  const TerminalStatistics = () => (
    <div className="w-full flex half:flex-col gap-1 p-0 m-0">
      {showAnime && (
        <div className="flex flex-col w-full">
          <TerminalGrid data={animeDataAsGridItemProps} rightText={animeTitle} centerText="Values" />
        </div>
      )}
      {showManga && (
        <div className="flex flex-col w-full">
          <TerminalGrid data={mangaDataAsGridItemProps} rightText={mangaTitle} centerText="Values" />
        </div>
      )}
    </div>
  )

  return (
    <section id="mal-statistics">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={<DefaultStatistics />}
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "mal",
                section: "statistics",
                type: "all",
                size,
              })}
            />
            <TerminalStatistics />
          </>
        }
      />
    </section>
  )
}
