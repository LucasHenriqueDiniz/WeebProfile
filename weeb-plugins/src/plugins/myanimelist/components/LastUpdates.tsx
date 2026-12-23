import { format } from "date-fns"
import React from "react"
import { FaList, FaStar } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { type MediaRow, MediaRows, mediaRowsHeight } from "../../../templates/Default/MediaRows"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { itemCascade, useAnimations, withCascade } from "../../../templates/animations"
import { emojiStatus } from "../../../utils/emoji"
import { ImageComponent } from "../../../utils/image"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { LastUpdatesAnime, LastUpdatesManga, MyAnimeListConfig, MyAnimeListData } from "../types"

function getStatusColor(status: string) {
  switch (status) {
    case "Completed":
      return "text-mal-completed"
    case "Plan to Watch":
      return "text-mal-plan-to-watch"
    case "Plan to Read":
      return "text-mal-plan-to-read"
    case "Watching":
      return "text-mal-watching"
    case "Reading":
      return "text-mal-reading"
    case "On Hold":
      return "text-mal-on-hold"
    case "Dropped":
      return "text-mal-dropped"
    default:
      return "text-mal-watching"
  }
}

interface LastUpdatesProps {
  data: MyAnimeListData["last_updated"]
  config: MyAnimeListConfig
  style: "default" | "terminal"
  size: "half" | "full"
  hideTerminalEmojis?: boolean
}

/** One update of the full list, and the gap between two. */
const UPDATE_HEIGHT = 75
const UPDATE_GAP = 10

/** The default style's list, without the section title. Its 4px are the margin under that title. */
export function updatesHeight(count: number, listStyle: MyAnimeListConfig["last_activity_list_style"]): number {
  if (count === 0) return 0
  return 4 + (listStyle === "compact" ? mediaRowsHeight(count) : count * UPDATE_HEIGHT + (count - 1) * UPDATE_GAP)
}

/** The terminal list: three lines of 20px an update, or one. */
export function terminalUpdatesHeight(count: number, listStyle: MyAnimeListConfig["last_activity_list_style"]): number {
  if (count === 0) return 0
  return listStyle === "compact" ? count * 20 + (count - 1) * 4 : count * 68 + (count - 1) * 8
}

/** Where the person is: "12 of 24", "chapter 41" without a total, null when neither is known. */
function progressLabel(update: LastUpdatesAnime | LastUpdatesManga): string | null {
  const isAnime = "episodes_total" in update
  const total = isAnime ? (update.episodes_total ?? 0) : (update.chapters_total ?? 0)
  const current = isAnime ? (update.episodes_seen ?? 0) : (update.chapters_read ?? 0)
  if (current <= 0) return null
  return total > 0 ? `${current} of ${total}` : `${isAnime ? "episode" : "chapter"} ${current}`
}

/** The same update on one short row: no bar, and the day without the hour. */
function compactUpdate(update: LastUpdatesAnime | LastUpdatesManga): MediaRow {
  const progress = progressLabel(update)
  const score = update.score ?? 0
  return {
    image: update.image,
    title: update.title,
    subtitle: (
      <>
        <span className={`font-medium ${getStatusColor(update.status)}`}>{update.status}</span>
        {progress && ` · ${progress}`}
      </>
    ),
    meta: (
      <span className="flex items-center gap-3">
        {score > 0 && (
          <span className="flex items-center gap-1 font-semibold text-default-highlight">
            <FaStar size={12} className="text-default-highlight" /> {score}
          </span>
        )}
        {format(new Date(update.date), "MMM d")}
      </span>
    ),
  }
}

function DefaultUpdate({ update }: { update: LastUpdatesAnime | LastUpdatesManga }): React.ReactElement {
  const bar = useAnimations() ? " weeb-bar" : ""
  const isAnime = "episodes_total" in update
  const title = update.title
  const imgSrc = update.image
  const total = isAnime ? (update.episodes_total ?? 0) : (update.chapters_total ?? 0)
  const current = isAnime ? (update.episodes_seen ?? 0) : (update.chapters_read ?? 0)
  const status = update.status
  const date = format(new Date(update.date), "MMM d, h:mm a")
  const score = update.score ?? 0

  const planned = status.startsWith("Plan to")
  // "? / ?" said nothing: without a total it is where the person is, without either only the status.
  const progress = progressLabel(update)
  const share = status === "Completed" ? 100 : total > 0 ? Math.min(100, (current / total) * 100) : null

  return (
    <div className="flex w-full gap-3" style={{ height: UPDATE_HEIGHT }}>
      {/* The covers are portraits: a square cut their titles and faces. */}
      <div className="flex-shrink-0 overflow-hidden rounded-md" style={{ width: 52, height: UPDATE_HEIGHT }}>
        <ImageComponent url64={imgSrc} alt={title} className="w-full h-full object-cover" width={52} height={75} />
      </div>
      <div className="flex flex-col justify-center flex-1 min-w-0">
        <div className="flex items-baseline gap-3" style={{ lineHeight: "22px" }}>
          <h3 className="flex-1 font-semibold truncate text-default-text" style={{ fontSize: 15 }}>
            {title}
          </h3>
          {score > 0 && (
            <span
              className="flex items-center gap-1 font-semibold text-default-highlight flex-shrink-0"
              style={{ fontSize: 14 }}
            >
              <FaStar size={12} className="text-default-highlight" /> {score}
            </span>
          )}
        </div>
        <span
          className={`block w-full overflow-hidden rounded-full ${getStatusColor(status)}`}
          style={{ height: 6, margin: "7px 0 6px", background: "color-mix(in srgb, currentColor 22%, transparent)" }}
        >
          {!planned && (
            <span
              className={`block h-full rounded-full${bar}`}
              style={
                share === null
                  ? { background: "linear-gradient(to right, currentColor, transparent)" }
                  : { width: `${share}%`, background: "currentColor" }
              }
            />
          )}
        </span>
        <div
          className="flex justify-between items-baseline gap-3 whitespace-nowrap"
          style={{ fontSize: 13, lineHeight: "18px" }}
        >
          <span className="truncate text-default-muted">
            <span className={`font-medium ${getStatusColor(status)}`}>{status}</span>
            {progress && ` · ${progress}`}
          </span>
          <span className="text-default-muted flex-shrink-0">{date}</span>
        </div>
      </div>
    </div>
  )
}

/**
 * One terminal line of an update: 20px in every engine. Left to the font, the status line's
 * emoji made it 26px in Chrome and less in Firefox and WebKit, so a card sized for Chrome had
 * up to 10px of blank space an entry in Safari (measured 18/11/2026).
 */
const TERMINAL_LINE: React.CSSProperties = { height: 20, lineHeight: "20px" }

function TerminalUpdate({
  update,
  hideTerminalEmojis = false,
}: {
  update: LastUpdatesAnime | LastUpdatesManga
  hideTerminalEmojis?: boolean
}): React.ReactElement {
  const animations = useAnimations()
  const isAnime = "episodes_total" in update
  const title = update.title
  const total = isAnime ? (update.episodes_total ?? 0) : update.chapters_total || 0
  const current = isAnime ? (update.episodes_seen ?? 0) : update.chapters_read || 0
  const status = update.status
  const date = format(new Date(update.date), "MMM d, h:mm a")
  const score = update.score ?? 0

  // No total (a manga still running) means the progress is unknown, not 0%: "41/?" used
  // to read "0%" over an empty bar. The bar is drawn half full, like the default style's,
  // and a completed entry is full whether or not MyAnimeList has its total.
  const percentage = status === "Completed" ? 100 : total === 0 ? null : Math.round((current / total) * 100) || 0

  return (
    <div className="flex flex-col gap-1">
      <div className="text-terminal-warning truncate font-bold text-md" style={TERMINAL_LINE}>
        * {title}
      </div>
      <div className="flex items-center" style={TERMINAL_LINE}>
        {/* nowrap: "?%" broke after the "?" and took two lines, 19px more per entry. */}
        <span className="text-terminal-muted font-bold whitespace-nowrap flex-shrink-0">{percentage ?? "?"}%</span>
        <span
          className={`text-mal-${status.toLowerCase().split(" ").join("-")} flex flex-1 min-w-0 mx-1 overflow-hidden${animations ? " weeb-bar" : ""}`}
        >
          {/* Each half clips its own blocks at its share of the line. 36 characters were wider
              than the line beside a long count, and centered: the progress lost both ends. */}
          <span className="overflow-hidden whitespace-nowrap" style={{ width: `${Math.min(100, percentage ?? 50)}%` }}>
            {"█".repeat(100)}
          </span>
          <span className="flex-1 overflow-hidden whitespace-nowrap">{"░".repeat(100)}</span>
        </span>
        <span className="text-terminal-muted whitespace-nowrap flex-shrink-0">
          {current}/{total === 0 || !total ? "?" : total}
        </span>
      </div>
      <div className="flex justify-between" style={TERMINAL_LINE}>
        <span className="font-bold">
          <span className={`text-mal-${status.toLowerCase().split(" ").join("-")}`}>
            {emojiStatus(status, hideTerminalEmojis)} {status}
          </span>{" "}
          | {score === 0 || !score ? "-" : score}/10
        </span>
        <span className="text-terminal-muted">{date}</span>
      </div>
    </div>
  )
}

/** The same update on one line: the title, then the status and where the person is. */
function TerminalCompactUpdate({ update }: { update: LastUpdatesAnime | LastUpdatesManga }): React.ReactElement {
  const isAnime = "episodes_total" in update
  const total = isAnime ? update.episodes_total : update.chapters_total
  const current = (isAnime ? update.episodes_seen : update.chapters_read) ?? 0
  return (
    <div className="flex gap-2" style={TERMINAL_LINE}>
      <span className="text-terminal-warning truncate flex-1 min-w-0 font-bold">* {update.title}</span>
      <span className={`text-mal-${update.status.toLowerCase().split(" ").join("-")} whitespace-nowrap flex-shrink-0`}>
        {update.status}
      </span>
      <span className="text-terminal-muted whitespace-nowrap flex-shrink-0">
        {current}/{total || "?"}
      </span>
    </div>
  )
}

export function LastUpdates({ data, config, style, hideTerminalEmojis = false }: LastUpdatesProps): React.ReactElement {
  const animations = useAnimations()
  if (!data) {
    return <></>
  }

  // Filtrar baseado nas configurações de hide
  const hideAnime = config.last_activity_hide_anime ?? false
  const hideManga = config.last_activity_hide_manga ?? false

  let array: (LastUpdatesAnime | LastUpdatesManga)[] = []
  if (!hideAnime && !hideManga) {
    array = [...data.anime, ...data.manga]
  } else if (!hideAnime) {
    array = data.anime
  } else if (!hideManga) {
    array = data.manga
  }

  let allUpdates = array.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const title = config.last_activity_title || "Recent Anime Activity"
  const maxItems = config.last_activity_max ?? 6
  // O metadata declarava last_activity_hide_title e nada lia: o toggle aparecia no
  // diálogo e não escondia coisa nenhuma. Todas as outras seções respeitam o seu.
  const hideTitle = config.last_activity_hide_title ?? false

  if (maxItems && allUpdates.length > maxItems) {
    allUpdates = allUpdates.slice(0, maxItems)
  }
  // Nothing to list: no title either, as calculateHeight counts it.
  if (allUpdates.length === 0) return <></>
  const cascade = animations ? itemCascade(allUpdates.length) : null
  const compact = config.last_activity_list_style === "compact"

  return (
    <section id="mal-last-updates">
      <RenderBasedOnStyle
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaList />} />}
            {compact ? (
              <div style={{ marginTop: 4 }}>
                <MediaRows cover="portrait" rows={allUpdates.map(compactUpdate)} />
              </div>
            ) : (
              <div className="flex flex-col" style={{ gap: UPDATE_GAP, marginTop: 4 }}>
                {allUpdates.map((update, index) => (
                  <DefaultUpdate key={index} update={update} />
                ))}
              </div>
            )}
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "mal",
                section: "last_updates",
                limit: maxItems,
              })}
            />
            <div
              className={withCascade(`flex flex-col ${compact ? "gap-1" : "gap-2"}`, cascade)}
              style={cascade?.style}
            >
              {allUpdates.map((update, index) =>
                compact ? (
                  <TerminalCompactUpdate key={index} update={update} />
                ) : (
                  <TerminalUpdate key={index} update={update} hideTerminalEmojis={hideTerminalEmojis} />
                )
              )}
            </div>
          </>
        }
        style={style}
      />
    </section>
  )
}
