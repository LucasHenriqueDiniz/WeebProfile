/**
 * The charts of the code habits section: a column per hour, and a row per weekday or language.
 *
 * Every hour used to carry its count, zeros included, and every weekday took two lines: 604px of
 * card where nothing stood out. Now the busiest one does, and only it is labelled on the hours.
 */

import React from "react"
import { useAnimations, useItemCascade, withCascade } from "../../../templates/animations"
import { abbreviateNumber } from "../../../utils/number"

/** The busiest hour's count, the columns, the axis. */
const PEAK_LINE = 16
const COLUMNS_HEIGHT = 64
const AXIS_LINE = 18
export const HOURS_HEIGHT = PEAK_LINE + COLUMNS_HEIGHT + AXIS_LINE

export const BAR_ROW = 20
export const BAR_GAP = 4
export const barRowsHeight = (count: number): number => (count === 0 ? 0 : count * BAR_ROW + (count - 1) * BAR_GAP)

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

export function HourColumns({
  commits,
  color,
  mutedColor,
}: {
  commits: Record<string | number, number>
  color: string
  mutedColor: string
}): React.ReactElement {
  const cascade = useItemCascade(24)
  const max = Math.max(1, ...HOURS.map((hour) => commits[hour] || 0))
  const peak = HOURS.find((hour) => commits[hour] === max)
  return (
    <div className={withCascade("flex w-full", cascade)} style={{ height: HOURS_HEIGHT, gap: 3, ...cascade?.style }}>
      {HOURS.map((hour) => {
        const count = commits[hour] || 0
        return (
          <div key={hour} className="flex flex-col flex-1 items-center justify-end min-w-0">
            {hour === peak && (
              <span
                className="font-semibold whitespace-nowrap"
                style={{ fontSize: 12, lineHeight: `${PEAK_LINE}px`, color }}
              >
                {abbreviateNumber(count)}
              </span>
            )}
            <span
              className="block w-full"
              style={{
                // An hour with no commit keeps a line, so the day still reads as 24 hours.
                height: count === 0 ? 2 : Math.max(5, Math.round((count / max) * COLUMNS_HEIGHT)),
                borderRadius: count === 0 ? 1 : "3px 3px 0 0",
                background: count === 0 ? mutedColor : color,
                opacity: count === 0 ? 0.4 : hour === peak ? 1 : 0.62,
              }}
            />
            <span
              className="whitespace-nowrap"
              style={{ fontSize: 12, lineHeight: `${AXIS_LINE}px`, height: AXIS_LINE, color: mutedColor }}
            >
              {hour % 6 === 0 ? `${hour}h` : ""}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function BarRows({
  rows,
  nameWidth,
}: {
  rows: Array<{ name: string; value: string; share: number; color: string }>
  nameWidth: number
}): React.ReactElement {
  const bar = useAnimations() ? " weeb-bar" : ""
  return (
    <div className="flex flex-col w-full" style={{ gap: BAR_GAP }}>
      {rows.map((row) => (
        <div
          key={row.name}
          className="flex items-center gap-2 w-full"
          style={{ height: BAR_ROW, fontSize: 13, lineHeight: `${BAR_ROW}px` }}
        >
          <span className="truncate flex-shrink-0 text-default-text" style={{ width: nameWidth }}>
            {row.name}
          </span>
          <span className="flex-1 min-w-0" style={{ height: 8 }}>
            <span
              className={`block h-full rounded-sm${bar}`}
              style={{ width: `${row.share > 0 ? Math.max(3, row.share * 100) : 0}%`, background: row.color }}
            />
          </span>
          <span className="text-right flex-shrink-0 font-medium text-default-muted tabular-nums" style={{ width: 32 }}>
            {row.value}
          </span>
        </div>
      ))}
    </div>
  )
}
