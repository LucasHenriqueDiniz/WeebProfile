import React from "react"
import { FaBookOpen, FaPlay } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { BigStats, BIG_STATS_HEIGHT } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { StatPairs, statPairsHeight } from "../../../templates/Default/StatPairs"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { formatNumber } from "../../shared/utils/formatting"
import type { AniListConfig, AniListStatistics } from "../types"

interface StatisticsProps {
  statistics: AniListStatistics
  config: AniListConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

/** AniList pontua de 0 a 100; mostrar como /100 evita confusão com a escala /10 do MAL. */
const formatScore = (score: number) => (score > 0 ? `${score.toFixed(1)}/100` : "—")

/** minutesWatched vira dias, que é como o próprio AniList apresenta. */
const formatDays = (minutes: number) => `${(minutes / 1440).toFixed(1)}d`

/** Default style: the big number, a gap and the three lines under it. */
const STATISTICS_GAP = 8
export const STATISTICS_HEIGHT = BIG_STATS_HEIGHT + STATISTICS_GAP + statPairsHeight(3, 1)

/** "78.4" beside "Mean score" needs no "/100" on a card that is all AniList. */
const shortScore = (score: number) => (score > 0 ? score.toFixed(1) : "—")

export function Statistics({
  statistics,
  config,
  style = "default",
  size = "half",
}: StatisticsProps): React.ReactElement {
  const media = config.statistics_media ?? "both"
  const showAnime = media === "both" || media === "anime"
  const showManga = media === "both" || media === "manga"

  const hideTitle = config.statistics_hide_title === true || config.statistics_hide_title === "true"
  const title = config.statistics_title || "AniList Statistics"

  const blocks = [
    ...(showAnime
      ? [
          {
            total: { value: formatNumber(statistics.animeCount), label: "anime", icon: <FaPlay /> },
            pairs: [
              { label: "Episodes", value: formatNumber(statistics.episodesWatched) },
              { label: "Days watched", value: formatDays(statistics.minutesWatched).replace("d", "") },
              { label: "Mean score", value: shortScore(statistics.animeMeanScore) },
            ],
          },
        ]
      : []),
    ...(showManga
      ? [
          {
            total: { value: formatNumber(statistics.mangaCount), label: "manga", icon: <FaBookOpen /> },
            pairs: [
              { label: "Chapters", value: formatNumber(statistics.chaptersRead) },
              { label: "Volumes", value: formatNumber(statistics.volumesRead) },
              { label: "Mean score", value: shortScore(statistics.mangaMeanScore) },
            ],
          },
        ]
      : []),
  ]

  return (
    <section id="anilist-statistics">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            {/* Two columns at both sizes: the count of each kind, then what makes it up. */}
            <div className="flex w-full" style={{ gap: size === "half" ? 28 : 48 }}>
              {blocks.map(({ total, pairs }) => (
                <div key={total.label} className="flex flex-col flex-1 min-w-0" style={{ gap: STATISTICS_GAP }}>
                  <BigStats items={[total]} />
                  <StatPairs items={pairs} columns={1} />
                </div>
              ))}
            </div>
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand command={getPseudoCommands({ plugin: "anilist", section: "statistics", size })} />
            {showAnime && (
              <>
                <TerminalLineWithDots title="Anime" value={abbreviateNumber(statistics.animeCount)} />
                <TerminalLineWithDots title="Episodes" value={abbreviateNumber(statistics.episodesWatched)} />
                <TerminalLineWithDots title="Time watched" value={formatDays(statistics.minutesWatched)} />
                <TerminalLineWithDots title="Anime score" value={formatScore(statistics.animeMeanScore)} />
              </>
            )}
            {showManga && (
              <>
                <TerminalLineWithDots title="Manga" value={abbreviateNumber(statistics.mangaCount)} />
                <TerminalLineWithDots title="Chapters" value={abbreviateNumber(statistics.chaptersRead)} />
                <TerminalLineWithDots title="Volumes" value={abbreviateNumber(statistics.volumesRead)} />
                <TerminalLineWithDots title="Manga score" value={formatScore(statistics.mangaMeanScore)} />
              </>
            )}
          </>
        }
      />
    </section>
  )
}
