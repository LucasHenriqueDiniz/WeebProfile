import { BIG_STATS_HEIGHT } from "../../templates/Default/BigStats"
import { DEFAULT_GRID_HEIGHT } from "../../templates/Default/DefaultGrid"
import { MEDIA_ROW_HEIGHT, mediaRowsHeight } from "../../templates/Default/MediaRows"
import type { BasePluginConfig } from "../shared/types/base"
import { EMPTY_LINE_HEIGHT } from "./components/EmptyLine"
import { FEATURED_LABEL_HEIGHT } from "./components/Statistics"
import { LASTFM_SOURCE, type MusicSource, shownTotals } from "./source"
import type { LastFmData } from "./types"

/**
 * Measured 18/11/2026 in Chrome 158, Firefox 150 and WebKit 26.4 (`audit:heights`);
 * `section-heights.test.ts` pins it. Until then a hidden title still counted 40px (and the
 * statistics' gap after it), the terminal counted its body's 8px padding once per section
 * (32px of blank space under a terminal card with all five) and 17px a TerminalList line
 * for 16, the terminal statistics 52px without the featured track for 72 (20px cut), and
 * the `default` grid a fixed height whatever the number of items.
 */
export function calculateMusicHeight(
  config: BasePluginConfig,
  data: LastFmData,
  size: "half" | "full",
  source: MusicSource = LASTFM_SOURCE
): number {
  const ne = config.nonEssential || {}
  const isTerminal = (config as { style?: string }).style === "terminal"
  const gapH = size === "half" ? 10 : 12
  // DefaultTitle, with the interval as its subtitle, and `gap-2` after it.
  const title = (hidden: boolean | undefined): number => (hidden ? 0 : 48)

  // Terminal heights leave out the `.terminal-body` padding, added once at the end.
  // TerminalGrid: TerminalCommand + grid header + n rows
  const terminalGridH = (n: number): number => (n > 0 ? 44 + n * 20 : 0)
  // TerminalCommand + n TerminalLine rows (`sm-text`, 16px)
  const terminalListH = (n: number): number => (n > 0 ? 24 + n * 16 : 0)
  // TerminalTree: header + n items (title + value, plus subtitle row if present)
  const terminalTreeH = (n: number, hasSubtitle: boolean): number => (n > 0 ? 43 + n * (hasSubtitle ? 60 : 40) : 0)
  // EmptyLine in place of the list: one TerminalLine, or the title and the line
  const emptyH = (hideTitle: boolean | undefined): number =>
    isTerminal ? terminalListH(1) : title(hideTitle) + EMPTY_LINE_HEIGHT
  // DefaultImageGrid: rows of 100px (limited to multiples of 4)
  const defaultImageGridH = (n: number): number => {
    const cols = size === "half" ? 4 : 8
    const limited = Math.floor(n / 4) * 4
    const rows = limited > 0 ? Math.ceil(limited / cols) : 0
    return rows * 100 + Math.max(0, rows - 1) * 4
  }

  const topItemHeight = (
    n: number,
    displayStyle: string,
    hasSubtitle: boolean,
    hideTitle: boolean | undefined
  ): number => {
    if (n === 0) return source.emptyText ? emptyH(hideTitle) : 0
    if (isTerminal) {
      if (displayStyle === "list") return terminalListH(n)
      if (displayStyle === "grid") return terminalGridH(n)
      return terminalTreeH(n, hasSubtitle)
    }
    if (displayStyle === "list") return title(hideTitle) + mediaRowsHeight(n)
    if (displayStyle === "grid") return title(hideTitle) + defaultImageGridH(n)
    return title(hideTitle) + DEFAULT_GRID_HEIGHT
  }

  let h = 0
  for (const s of config.sections) {
    if (s === "statistics") {
      const hasFeatured = !ne.statistics_hide_featured_track && !!data.featuredTrack
      if (isTerminal) {
        // TerminalCommand, a TerminalLineWithDots for each total and the featured track.
        h += 24 + shownTotals(source, data.statistics).length * 20 + (hasFeatured ? 38 : 0)
      } else {
        const titleH = ne.statistics_hide_title ? 0 : 40 + gapH
        const featuredH = hasFeatured ? gapH + FEATURED_LABEL_HEIGHT + MEDIA_ROW_HEIGHT : 0
        h += titleH + BIG_STATS_HEIGHT + featuredH
      }
    } else if (s === "recent_tracks") {
      const max = ne.recent_tracks_max ?? 5
      const n = Math.min(data.recentTracks?.length ?? max, max)
      if (n === 0) {
        if (source.emptyText) h += emptyH(ne.recent_tracks_hide_title)
        continue
      }
      h += isTerminal ? terminalListH(n) : title(ne.recent_tracks_hide_title) + mediaRowsHeight(n)
    } else if (s === "top_artists") {
      const max = ne.top_artists_max ?? 5
      const n = Math.min(data.topArtists?.length ?? max, max)
      h += topItemHeight(n, ne.top_artists_style ?? "default", false, ne.top_artists_hide_title)
    } else if (s === "top_albums") {
      const max = ne.top_albums_max ?? 5
      const n = Math.min(data.topAlbums?.length ?? max, max)
      h += topItemHeight(n, ne.top_albums_style ?? "default", false, ne.top_albums_hide_title)
    } else if (s === "top_tracks") {
      const max = ne.top_tracks_max ?? 5
      const n = Math.min(data.topTracks?.length ?? max, max)
      h += topItemHeight(n, ne.top_tracks_style ?? "default", true, ne.top_tracks_hide_title)
    }
  }
  // The terminal body and its padding are drawn once around all the sections.
  return isTerminal && config.sections.length > 0 ? h + 8 : h
}
