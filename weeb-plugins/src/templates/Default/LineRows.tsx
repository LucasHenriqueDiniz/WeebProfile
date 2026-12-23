/**
 * LineRows - uma linha por item: marca, título e, à direita, o detalhe
 *
 * For lists whose item is a name and one or two facts (a solved problem, a kata). On DefaultList
 * those facts took a second line, and the date sat alone at the far right of it.
 */

import React from "react"
import { ExternalLink } from "../../utils/external-link"
import { useItemCascade, withCascade } from "../animations"

export const LINE_ROW_HEIGHT = 28

export interface LineRow {
  /** Before the title: a badge or an icon. */
  lead?: React.ReactNode
  title: React.ReactNode
  meta?: React.ReactNode
  href?: string
}

interface LineRowsProps {
  rows: LineRow[]
  /** Width of the `lead` column, so the titles start at the same place. */
  leadWidth?: number
}

export function LineRows({ rows, leadWidth }: LineRowsProps): React.ReactElement {
  const cascade = useItemCascade(rows.length)
  // A row without a lead keeps its place, unless no row has one.
  const hasLeads = rows.some((row) => row.lead)
  return (
    <div className={withCascade("flex flex-col w-full", cascade)} style={cascade?.style}>
      {rows.map((row, index) => (
        <ExternalLink
          key={index}
          href={row.href}
          className="flex items-center gap-2.5 w-full overflow-hidden"
          style={{ height: LINE_ROW_HEIGHT, lineHeight: `${LINE_ROW_HEIGHT}px` }}
        >
          {hasLeads && (
            <span className="inline-flex items-center flex-shrink-0" style={{ width: leadWidth }}>
              {row.lead}
            </span>
          )}
          <span className="flex-1 truncate text-sm font-medium text-default-text">{row.title}</span>
          {row.meta && <span className="text-xs text-default-muted whitespace-nowrap flex-shrink-0">{row.meta}</span>}
        </ExternalLink>
      ))}
    </div>
  )
}
