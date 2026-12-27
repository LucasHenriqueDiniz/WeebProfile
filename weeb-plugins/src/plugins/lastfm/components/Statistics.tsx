import React from "react"
import { IoStatsChartOutline } from "react-icons/io5"
import { BigStats } from "../../../templates/Default/BigStats"
import { MediaRows } from "../../../templates/Default/MediaRows"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { LASTFM_SOURCE, type MusicSource, shownTotals } from "../source"
import type { LastFmData } from "../types"

interface StatisticsProps {
  data: LastFmData
  config: {
    statistics_title?: string
    statistics_hide_title?: boolean
    statistics_hide_featured_track?: boolean
  }
  style?: "default" | "terminal"
  size?: "half" | "full"
  source?: MusicSource
}

/** The "Top track" line over the track. */
export const FEATURED_LABEL_HEIGHT = 24

const TerminalFeaturedTrack = ({ track }: { track: { track: string; artist: string } }): React.ReactElement => {
  return (
    // `items-start` dimensiona os filhos por fit-content: sem o `w-full`, o span
    // fica tão largo quanto o texto inteiro e o `truncate` nunca chega a ellipsar —
    // quem cortava era o overflow:hidden do card, no meio da palavra e sem "…".
    <div className="flex w-full flex-col items-start">
      <span className="shrink-0 whitespace-nowrap font-semibold text-terminal-warning">Top Track:</span>
      <span className="w-full truncate text-terminal-muted-light">{`${track.track} by ${track.artist}`}</span>
    </div>
  )
}

export function Statistics({
  data,
  config,
  style = "default",
  size = "half",
  source = LASTFM_SOURCE,
}: StatisticsProps): React.ReactElement {
  // Ensure we have valid data with defaults
  if (!data || typeof data !== "object") {
    return <></>
  }

  const statistics = data.statistics || { totalScrobbles: "0", totalArtists: "0", lovedTracks: "0" }
  const totals = shownTotals(source, statistics)

  return (
    <section id={`${source.plugin}-statistics`}>
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full flex flex-col gap-3 half:gap-2.5">
            {!config?.statistics_hide_title && (
              <DefaultTitle title={config?.statistics_title || "Music Statistics"} icon={<IoStatsChartOutline />} />
            )}

            <BigStats
              items={totals.map(({ title, key }) => {
                const value = abbreviateNumber(String(statistics[key] || "0"))
                const label = title.toLowerCase()
                return { value, label: nounFor(value, label.replace(/s$/, ""), label) }
              })}
            />
            {!config?.statistics_hide_featured_track && data?.featuredTrack && (
              <div className="flex flex-col w-full">
                <p className="text-default-muted" style={{ fontSize: 13, lineHeight: `${FEATURED_LABEL_HEIGHT}px` }}>
                  Top track
                </p>
                <MediaRows
                  rows={[
                    {
                      image: data.featuredTrack.image,
                      title: data.featuredTrack.track,
                      subtitle: data.featuredTrack.artist,
                    },
                  ]}
                />
              </div>
            )}
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: source.plugin,
                section: "statistics",
                size,
              })}
            />
            {totals.map(({ title, key }) => (
              <TerminalLineWithDots key={key} title={title} value={abbreviateNumber(String(statistics[key] || "0"))} />
            ))}
            {!config?.statistics_hide_featured_track && data?.featuredTrack && (
              <TerminalFeaturedTrack track={data.featuredTrack} />
            )}
          </>
        }
      />
    </section>
  )
}
