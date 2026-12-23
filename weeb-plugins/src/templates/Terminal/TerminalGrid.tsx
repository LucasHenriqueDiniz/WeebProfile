import React from "react"
import type { GridItemProps } from "../types"
import { AnimatedNumber } from "../AnimatedNumber"
import { useItemCascade, withCascade } from "../animations"

interface TerminalGridProps {
  data: GridItemProps[]
  rightText?: string
  centerText?: string
  leftText?: string
}

/**
 * Every row fills every column. The grid takes a third column when any item has a
 * subtitle, and it used to leave the cell out of the header when there was no
 * `centerText`, and out of an item when that item had no subtitle. The cells after it
 * then moved up a column: with a two-cell header the first item's title sat in the header
 * row, and a list where some repositories have a description drew a different number of
 * rows than items, so the height the plugins compute (header plus one row per item) was
 * wrong both ways.
 */
function TerminalGridItem({
  title,
  subtitle,
  value,
  index,
  columns,
}: GridItemProps & { index: number; columns: 2 | 3 }): React.ReactElement {
  const isOdd = index % 2 === 0
  return (
    <>
      <span
        className={`font-semibold w-full truncate text-sm text-terminal-warning pl-1 ${isOdd ? "bg-terminal-stripe" : ""}`}
      >
        {title}
      </span>
      {columns === 3 && (
        <span
          className={`text-terminal-muted-light w-full text-center truncate text-sm ${isOdd ? "bg-terminal-stripe" : ""}`}
        >
          {subtitle}
        </span>
      )}
      <span
        className={`text-terminal-muted text-sm w-full truncate pl-2 pr-1 text-end ${isOdd ? "bg-terminal-stripe" : ""}`}
      >
        <AnimatedNumber value={value} />
      </span>
    </>
  )
}

function TerminalGridHeader({
  rightText,
  centerText,
  leftText,
  columns,
}: {
  rightText?: string
  centerText?: string
  leftText?: string
  columns: 2 | 3
}): React.ReactElement {
  if (!rightText) return <></>
  return (
    <>
      <span className="truncate text-sm text-white font-semibold bg-terminal-highlight text-center px-1">
        {rightText}
      </span>
      {columns === 3 ? (
        <>
          <span className="truncate text-sm bg-terminal-highlight text-white font-semibold text-center px-1">
            {centerText}
          </span>
          <span className="text-sm whitespace-nowrap bg-terminal-highlight text-white font-semibold text-center px-1">
            {leftText}
          </span>
        </>
      ) : (
        // Two columns have no middle one: the last header names the value column.
        <span className="text-sm whitespace-nowrap bg-terminal-highlight text-white font-semibold text-center px-1">
          {leftText || centerText}
        </span>
      )}
    </>
  )
}

/**
 * The value column is as wide as its values and the names take the rest. In equal columns
 * "163 contributions" ran past the card's edge and was cut there, while a repository's name lost
 * half its letters beside an empty half of a column. The cap leaves a name its room when the
 * value is text, such as a license.
 */
const GRID_COLUMNS = {
  2: "minmax(0, 1fr) fit-content(70%)",
  3: "minmax(0, 1fr) minmax(0, 1fr) fit-content(50%)",
} as const

export function TerminalGrid({ data, rightText, centerText, leftText }: TerminalGridProps): React.ReactElement {
  const columns = data.some((item) => item.subtitle) ? 3 : 2
  // The cells are the grid's children: the header's, then each row's, left to right.
  const cascade = useItemCascade((rightText ? columns : 0) + data.length * columns)

  return (
    <div
      className={withCascade("grid", cascade)}
      style={{ gridTemplateColumns: GRID_COLUMNS[columns], ...cascade?.style }}
    >
      <TerminalGridHeader rightText={rightText} centerText={centerText} leftText={leftText} columns={columns} />
      {data.map((item, index) => (
        <TerminalGridItem key={`${index}-${item.title}`} {...item} index={index} columns={columns} />
      ))}
    </div>
  )
}
