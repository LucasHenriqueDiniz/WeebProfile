/**
 * StatPairs - pares rótulo/número em colunas, para o estilo default
 *
 * The label on the left and the number on the right of its column, both on one 24px line: the
 * numbers line up under each other instead of starting where the text before them ends.
 */

import React from "react"
import { AnimatedNumber } from "../AnimatedNumber"
import { useItemCascade, withCascade } from "../animations"

export const STAT_PAIR_HEIGHT = 24
export const STAT_PAIR_GAP = 4

export interface StatPair {
  icon?: React.ReactNode
  label: string
  value: string
}

/** Height of `count` pairs laid in `columns`. */
export function statPairsHeight(count: number, columns: number): number {
  const rows = Math.ceil(count / columns)
  return rows === 0 ? 0 : rows * STAT_PAIR_HEIGHT + (rows - 1) * STAT_PAIR_GAP
}

export function StatPairs({ items, columns }: { items: StatPair[]; columns: number }): React.ReactElement {
  const cascade = useItemCascade(items.length)
  const rows = Math.ceil(items.length / columns)
  return (
    <div
      className={withCascade("grid w-full", cascade)}
      style={{
        // Down the first column, then the next: related numbers stay under each other.
        gridAutoFlow: "column",
        gridTemplateRows: `repeat(${rows}, ${STAT_PAIR_HEIGHT}px)`,
        gridAutoColumns: "minmax(0, 1fr)",
        columnGap: 28,
        rowGap: STAT_PAIR_GAP,
        ...cascade?.style,
      }}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-2 min-w-0 text-sm"
          style={{ lineHeight: `${STAT_PAIR_HEIGHT}px` }}
        >
          {item.icon && (
            <span className="inline-flex justify-center flex-shrink-0 text-default-muted" style={{ width: 16 }}>
              {item.icon}
            </span>
          )}
          <span className="flex-1 truncate text-default-muted">{item.label}</span>
          <span
            className="flex-shrink-0 truncate font-semibold text-default-text tabular-nums"
            style={{ maxWidth: "70%" }}
          >
            <AnimatedNumber value={item.value} />
          </span>
        </div>
      ))}
    </div>
  )
}
