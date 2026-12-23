import React from "react"
import { FaQuestionCircle } from "react-icons/fa"
import { FaCircleCheck, FaCirclePause, FaCirclePlay, FaCircleXmark } from "react-icons/fa6"
import { IoStatsChartOutline } from "react-icons/io5"
import { Stat } from "../../../templates/Default/DefaultStatRow"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { HorizontalMultipleItemsBar } from "../../../templates/Default/HorizontalMultipleItemsBar"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalHorizontalMultipleItemsBar } from "../../../templates/Terminal/TerminalHorizontalMultipleItemsBar"
import { TerminalLine } from "../../../templates/Terminal/TerminalLine"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { AnimeStatistics, MangaStatistics, MyAnimeListConfig } from "../types"

interface StatisticsHorizontalBarProps {
  data: AnimeStatistics | MangaStatistics
  config: MyAnimeListConfig
  style: "default" | "terminal"
  size: "half" | "full"
  isAnime: boolean
}

/**
 * One status of the terminal legend. `mt-1` goes on the line: on the name alone it pushed the
 * name 4px below its number.
 */
function TerminalLegendLine({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value: number
}): React.ReactElement {
  return (
    <TerminalLine
      className={{ container: "mt-1", right: color }}
      right={`██ ${label}`}
      left={abbreviateNumber(value)}
    />
  )
}

function TerminalHorizontalBar({
  isAnime,
  watching,
  completed,
  onHold,
  dropped,
  planToWatch,
}: {
  isAnime: boolean
  watching: number
  completed: number
  onHold: number
  dropped: number
  planToWatch: number
}): React.ReactElement {
  // One line per status in the legend below the bar.
  const cascade = useItemCascade(5)
  return (
    <>
      <TerminalHorizontalMultipleItemsBar
        items={[
          { value: watching, className: "text-mal-watching" },
          { value: completed, className: "text-mal-completed" },
          { value: onHold, className: "text-mal-on-hold" },
          { value: dropped, className: "text-mal-dropped" },
          { value: planToWatch, className: "text-mal-plan-to-watch" },
        ]}
      />
      <span className={withCascade("flex flex-col", cascade)} style={cascade?.style}>
        <TerminalLegendLine color="text-mal-watching" label={isAnime ? "Watching" : "Reading"} value={watching} />
        <TerminalLegendLine color="text-mal-completed" label="Completed" value={completed} />
        <TerminalLegendLine color="text-mal-on-hold" label="On Hold" value={onHold} />
        <TerminalLegendLine color="text-mal-dropped" label="Dropped" value={dropped} />
        <TerminalLegendLine
          color="text-mal-plan-to-watch"
          label={isAnime ? "Plan to Watch" : "Plan to Read"}
          value={planToWatch}
        />
      </span>
    </>
  )
}

export function StatisticsHorizontalBar({
  data,
  config,
  style,
  size,
  isAnime,
}: StatisticsHorizontalBarProps): React.ReactElement {
  if (!data) {
    return <></>
  }

  const normalized = data as unknown as Record<string, number>
  const watching = normalized.watching ?? normalized.reading ?? 0
  const completed = normalized.completed ?? 0
  const onHold = normalized.on_hold ?? 0
  const dropped = normalized.dropped ?? 0
  const planToWatch = normalized.plan_to_watch ?? normalized.plan_to_read ?? 0

  const animeTitle = config.anime_bar_title || "Anime Statistics"
  const mangaTitle = config.manga_bar_title || "Manga Statistics"
  // Each bar its own option: `manga ?? anime` hid the anime bar's title whenever the manga
  // bar's option was set, false included, and calculateHeight read the option of the bar.
  const hideTitle = (isAnime ? config.anime_bar_hide_title : config.manga_bar_hide_title) ?? false

  return (
    <section id="mal-manga-or-anime-bar">
      <RenderBasedOnStyle
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle icon={<IoStatsChartOutline />} title={isAnime ? animeTitle : mangaTitle} />}
            <HorizontalMultipleItemsBar
              items={[
                { value: watching, className: "bg-mal-watching" },
                { value: completed, className: "bg-mal-completed" },
                { value: onHold, className: "bg-mal-on-hold" },
                { value: dropped, className: "bg-mal-dropped" },
                { value: planToWatch, className: isAnime ? "bg-mal-plan-to-watch" : "bg-mal-plan-to-read" },
              ]}
            />
            <ul className={`grid ${size === "full" ? "grid-cols-5" : "grid-cols-2"} gap-2 mt-2`}>
              <Stat
                title={isAnime ? "Watching" : "Reading"}
                value={watching.toString()}
                icon={<FaCirclePlay className="fill-mal-watching" />}
              />
              <Stat
                title="Completed"
                value={completed.toString()}
                icon={<FaCircleCheck className="fill-mal-completed" />}
              />
              <Stat title="On Hold" value={onHold.toString()} icon={<FaCirclePause className="fill-mal-on-hold" />} />
              <Stat title="Dropped" value={dropped.toString()} icon={<FaCircleXmark className="fill-mal-dropped" />} />
              <Stat
                title={isAnime ? "Plan to Watch" : "Plan to Read"}
                value={planToWatch.toString()}
                icon={<FaQuestionCircle className={isAnime ? "fill-mal-plan-to-watch" : "fill-mal-plan-to-read"} />}
              />
            </ul>
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "mal",
                section: isAnime ? "anime-bar" : "manga-bar",
                type: isAnime ? "anime" : "manga",
              })}
            />
            <TerminalHorizontalBar
              isAnime={isAnime}
              watching={watching}
              completed={completed}
              onHold={onHold}
              dropped={dropped}
              planToWatch={planToWatch}
            />
          </>
        }
        style={style}
      />
    </section>
  )
}
