import React from "react"
import { MdOutlineAudiotrack } from "react-icons/md"
import { MediaRows } from "../../../templates/Default/MediaRows"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalList } from "../../../templates/Terminal/TerminalList"
import type { ListItemProps, TerminalLineProps } from "../../../templates/types"
import { CascadeGroup } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { LASTFM_SOURCE, type MusicSource } from "../source"
import type { LastFmTrack } from "../types"
import { EmptyLine } from "./EmptyLine"

/** Last.fm writes "28 Dec 2025, 20:37": the year is said only when it is another one. */
function shortDate(date: string): string {
  const [, day, year, time] = date.match(/^(\d+ \w+) (\d{4}), (.+)$/) ?? []
  if (!day) return date
  return Number(year) === new Date().getFullYear() ? `${day}, ${time}` : `${day} ${year}`
}

const NowPlaying = () => (
  <span className="inline-flex items-center gap-1.5 font-semibold text-default-highlight">
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 12V6h2v6Zm4 0V1h2v11Zm4 0V4h2v8Z" fill="currentColor" />
    </svg>
    now
  </span>
)

interface RecentTracksProps {
  data: LastFmTrack[]
  interval?: string
  config: {
    recent_tracks_max?: number
    recent_tracks_title?: string
    recent_tracks_hide_title?: boolean
    hide_intervals?: boolean
  }
  style?: "default" | "terminal"
  size?: "half" | "full"
  source?: MusicSource
}

export function RecentTracks({
  data,
  interval,
  config,
  style = "default",
  size = "half",
  source = LASTFM_SOURCE,
}: RecentTracksProps): React.ReactElement {
  const emptyText = data?.length ? undefined : source.emptyText?.recent
  if (!data || (data.length === 0 && !emptyText)) {
    return <></>
  }

  const title = config.recent_tracks_title || "Recent Music Tracks"
  const hideTitle = config.recent_tracks_hide_title || false
  const hideIntervals = config.hide_intervals || false
  // Validar e limitar maxItems (máximo 50, mínimo 1)
  const rawMaxItems = config.recent_tracks_max || 5
  const maxItems = Math.max(1, Math.min(50, rawMaxItems))

  // Limitar dados - se não houver dados suficientes, usar o que tem disponível
  let limitedData = data
  if (data.length > maxItems) {
    limitedData = data.slice(0, maxItems)
  } else {
    // Se pediu mais do que tem disponível, usar todos os dados disponíveis
    limitedData = data
  }

  const listItems: ListItemProps[] = limitedData.map((track) => ({
    right: track.track,
    center: track.artist,
    left: track.date,
    image: track.image,
  }))

  const terminalListItems: TerminalLineProps[] = listItems.map((item) => ({
    right: typeof item.right === "string" ? item.right : String(item.right || ""),
    left: typeof item.left === "string" ? item.left : String(item.left || ""),
  }))

  return (
    <section id={`${source.plugin}-recent-tracks`}>
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="flex flex-col gap-2">
            {!hideTitle && (
              <DefaultTitle
                title={title}
                subtitle={hideIntervals ? undefined : interval}
                icon={<MdOutlineAudiotrack />}
              />
            )}
            {emptyText ? (
              <EmptyLine text={emptyText} style={style} />
            ) : (
              <MediaRows
                rows={limitedData.map((track) => ({
                  image: track.image,
                  title: track.track,
                  subtitle: track.artist,
                  meta: track.date === "now" ? <NowPlaying /> : shortDate(track.date),
                }))}
              />
            )}
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: source.plugin,
                section: "recent_tracks",
                period: interval,
                limit: maxItems,
                size,
              })}
            />
            {emptyText ? (
              <EmptyLine text={emptyText} style={style} />
            ) : (
              <CascadeGroup count={terminalListItems.length}>
                <TerminalList data={terminalListItems} />
              </CascadeGroup>
            )}
          </>
        }
      />
    </section>
  )
}
