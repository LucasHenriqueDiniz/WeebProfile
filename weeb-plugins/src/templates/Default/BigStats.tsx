/**
 * BigStats - números grandes com o rótulo embaixo, para o estilo default
 *
 * One column per number: the value first and large, what it counts under it in small text.
 * Fixed line heights, so a section that draws a row of them is BIG_STATS_HEIGHT tall whatever
 * the numbers are.
 */

import React from "react"
import { AnimatedNumber } from "../AnimatedNumber"
import { useItemCascade, withCascade } from "../animations"

/** The 32px value and the 18px label. */
export const BIG_STATS_HEIGHT = 50
/** Gap between two rows of numbers. */
export const BIG_STATS_ROW_GAP = 12

export interface BigStat {
  value: string
  label: string
  /** Beside the label, 12px. */
  icon?: React.ReactNode
  /** The value's color; the theme's highlight when left out. */
  color?: string
  /** Small text right after the value, such as a unit. */
  suffix?: React.ReactNode
}

interface BigStatsProps {
  items: BigStat[]
  /** Columns of the grid; one per item by default. */
  columns?: number
}

export function BigStats({ items, columns = items.length }: BigStatsProps): React.ReactElement {
  const cascade = useItemCascade(items.length)
  return (
    <div
      className={withCascade("grid w-full", cascade)}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        columnGap: 12,
        rowGap: BIG_STATS_ROW_GAP,
        ...cascade?.style,
      }}
    >
      {items.map((item, index) => (
        <div key={`${index}-${item.label}`} className="flex flex-col min-w-0">
          <p
            className="font-semibold text-default-highlight truncate tabular-nums"
            style={{ fontSize: 26, lineHeight: "32px", letterSpacing: "-0.02em" }}
          >
            <span style={item.color ? { color: item.color } : undefined}>
              <AnimatedNumber value={item.value} />
            </span>
            {item.suffix && (
              <span className="text-sm font-medium text-default-muted" style={{ letterSpacing: 0, marginLeft: 6 }}>
                {item.suffix}
              </span>
            )}
          </p>
          <p
            className="flex items-center gap-1.5 text-default-muted min-w-0"
            style={{ fontSize: 13, lineHeight: "18px" }}
          >
            {item.icon && <span className="inline-flex flex-shrink-0 text-xs">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
          </p>
        </div>
      ))}
    </div>
  )
}
