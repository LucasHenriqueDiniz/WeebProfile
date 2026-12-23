/** The grid of characters and people: shared by the component and calculateHeight. */

export const PORTRAIT_GAP = 10
/** 6px over two 16px lines. */
export const PORTRAIT_NAME_HEIGHT = 38

const CONTENT_WIDTH = { half: 399, full: 814 } as const
const MOST_COLUMNS = { half: 5, full: 10 } as const

/** Five to nine share the whole width of a full card, and the portraits keep their 2:3. */
export function portraitLayout(count: number, size: "half" | "full"): { columns: number; portraitHeight: number } {
  const columns = Math.min(MOST_COLUMNS[size], Math.max(5, count))
  const width = (CONTENT_WIDTH[size] - (columns - 1) * PORTRAIT_GAP) / columns
  return { columns, portraitHeight: Math.round(Math.min(200, width * 1.45)) }
}

export function portraitGridHeight(count: number, size: "half" | "full"): number {
  const { columns, portraitHeight } = portraitLayout(count, size)
  const rows = Math.ceil(count / columns)
  return 4 + rows * (portraitHeight + PORTRAIT_NAME_HEIGHT) + (rows - 1) * PORTRAIT_GAP
}
