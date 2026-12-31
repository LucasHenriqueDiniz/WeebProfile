/**
 * Every size of the League of Legends plugin, in one place, so the components draw exactly
 * what calculateHeight counts. No height depends on text: a long name ends in an ellipsis.
 */

import type { Size, Style } from "./options"
import type { ChampionStyle, HistoryStyle, LastMatchStyle, RankedStyle } from "./types"

/** `#svg-main section { padding: 0 8px }`, kept by both styles here. */
export const SECTION_PADDING_X = 8
/** DefaultTitle: a 28px row plus `my-1.5`. */
export const DEFAULT_TITLE = 40
/** Top padding of a default section with its title hidden, and bottom padding of every section. */
export const SECTION_PADDING_Y = 8
/** TerminalCommand: a 20px line with py-0.5. */
export const COMMAND_HEIGHT = 24
export const TERMINAL_GAP = 8
export const TERMINAL_LINE = 20

export const CONTENT_WIDTH: Record<Size, number> = { half: 415 - 2 * 8, full: 830 - 2 * 8 }

/** Between blocks: cards, rows, tiles. */
export const GAP = 8

/** Section chrome around a body: the title or the command above, the padding below. */
export function sectionHeight(style: Style, hideTitle: boolean, body: number): number {
  if (style === "terminal") return COMMAND_HEIGHT + TERMINAL_GAP + body + SECTION_PADDING_Y
  return (hideTitle ? SECTION_PADDING_Y : DEFAULT_TITLE) + body + SECTION_PADDING_Y
}

/** `count` blocks of `height` in `columns` columns, with the gap between rows. */
export function gridHeight(count: number, columns: number, height: number): number {
  const rows = Math.ceil(count / columns)
  return rows === 0 ? 0 : rows * height + (rows - 1) * GAP
}

// ---------------------------------------------------------------- rank

export function rankedHeight(style: RankedStyle, size: Size, showForm: boolean): number {
  if (style === "banner") {
    if (size === "full") return showForm ? 290 : 250
    return showForm ? 340 : 300
  }
  if (style === "emblem") {
    if (size === "full") return 172
    return showForm ? 240 : 206
  }
  return QUEUES.header + GAP + QUEUES.box[size]
}

export const QUEUES = { header: 36, box: { half: 270, full: 160 } } as const

// ---------------------------------------------------------------- champions

export const CARDS = {
  columns: { half: 4, full: 8 },
  /** Mastery cards, and the win rate ones, which write one line more. */
  height: { mastery: 184, best: 200 },
} as const

export const PODIUM = {
  /** The first place, then the others. */
  height: { half: [230, 196], full: [270, 230] },
  /** With the gaps, the whole content width: 116 + 151 + 116 and 254 + 290 + 254. */
  width: { half: [151, 116], full: [290, 254] },
} as const

export const ROW = { height: 56, columns: { half: 1, full: 2 } } as const

export function championsHeight(kind: "mastery" | "best", style: ChampionStyle, size: Size, count: number): number {
  if (style === "podium") return PODIUM.height[size][0]!
  if (style === "list") return gridHeight(count, ROW.columns[size], ROW.height)
  return gridHeight(count, CARDS.columns[size], CARDS.height[kind])
}

// ---------------------------------------------------------------- matches

export function lastMatchHeight(style: LastMatchStyle, size: Size): number {
  if (style === "banner") return size === "full" ? 220 : 268
  return size === "full" ? 84 : 124
}

export const TILES = { columns: { half: 6, full: 12 }, icon: 59, max: 104, space: 4 } as const

/**
 * A match as an icon over its score. While they fit in one line the icons grow to fill it,
 * up to `TILES.max`; more than a line keeps the small grid.
 */
export function historyTile(size: Size, count: number) {
  const oneLine = count <= TILES.columns[size]
  const share = Math.floor((CONTENT_WIDTH[size] - (count - 1) * GAP) / Math.max(1, count))
  const icon = oneLine ? Math.min(TILES.max, share) : TILES.icon
  const chip = icon >= 80 ? 24 : 19
  return { oneLine, icon, chip, height: icon + TILES.space + chip }
}

export function historyHeight(style: HistoryStyle, size: Size, count: number): number {
  if (style !== "icons") return gridHeight(count, 1, ROW.height)
  return gridHeight(count, TILES.columns[size], historyTile(size, count).height)
}

// ---------------------------------------------------------------- numbers

export const STAT_TILE = 72

/** Few enough per row for the numbers to stay large, and rows as even as they can be. */
export function statColumns(size: Size, count: number): number {
  if (size === "full") return count
  return count === 7 ? 4 : 3
}

export const statsHeight = (size: Size, count: number): number => gridHeight(count, statColumns(size, count), STAT_TILE)

export const ROLES_PANEL = { padding: 12, row: 32 } as const

export const rolesHeight = (count: number): number => gridHeight(count, 1, ROLES_PANEL.row) + 2 * ROLES_PANEL.padding
