/**
 * MediaRows - capa, título e uma linha embaixo; o detalhe à direita, no meio da linha
 *
 * For a list of things with a cover: a track, an album. The title is the theme's text color, so
 * the section's own title stays the only heading, and the detail does not share the line of the
 * subtitle, which used to be cut to make room for a date.
 */

import React from "react"
import { ExternalLink } from "../../utils/external-link"
import { ImageComponent } from "../../utils/image"
import { useItemCascade, withCascade } from "../animations"

export const MEDIA_ROW_HEIGHT = 46
export const MEDIA_ROW_GAP = 8

/** The width of a cover: a record is square, an anime or manga is 2:3. */
const COVER_WIDTH = { square: MEDIA_ROW_HEIGHT, portrait: 32 } as const

export interface MediaRow {
  /** Its place in a list the person put in order. */
  rank?: number
  image?: string | null
  title: string
  subtitle?: React.ReactNode
  meta?: React.ReactNode
  href?: string
}

export function mediaRowsHeight(count: number): number {
  return count === 0 ? 0 : count * MEDIA_ROW_HEIGHT + (count - 1) * MEDIA_ROW_GAP
}

export function MediaRows({
  rows,
  cover = "square",
}: {
  rows: MediaRow[]
  cover?: keyof typeof COVER_WIDTH
}): React.ReactElement {
  const cascade = useItemCascade(rows.length)
  const coverWidth = COVER_WIDTH[cover]
  // One cover that failed keeps its place, or its title would leave the line of the others.
  const hasCovers = rows.some((row) => row.image)
  return (
    <div className={withCascade("flex flex-col w-full", cascade)} style={{ gap: MEDIA_ROW_GAP, ...cascade?.style }}>
      {rows.map((row, index) => (
        <ExternalLink
          key={index}
          href={row.href}
          className="flex items-center gap-3 w-full overflow-hidden"
          style={{ height: MEDIA_ROW_HEIGHT }}
        >
          {row.rank !== undefined && (
            <span
              className="flex-shrink-0 text-right font-medium text-default-muted tabular-nums"
              style={{ width: 16, fontSize: 13 }}
            >
              {row.rank}
            </span>
          )}
          {hasCovers && (
            <span
              className="block flex-shrink-0 overflow-hidden rounded-md bg-default-15"
              style={{ width: coverWidth, height: MEDIA_ROW_HEIGHT }}
            >
              {row.image && (
                <ImageComponent
                  url64={row.image}
                  alt={row.title}
                  className="w-full h-full object-cover"
                  width={coverWidth}
                  height={MEDIA_ROW_HEIGHT}
                />
              )}
            </span>
          )}
          <span className="flex flex-col flex-1 min-w-0">
            <span className="truncate font-semibold text-default-text" style={{ fontSize: 15, lineHeight: "22px" }}>
              {row.title}
            </span>
            {row.subtitle && (
              <span className="truncate text-default-muted" style={{ fontSize: 13, lineHeight: "18px" }}>
                {row.subtitle}
              </span>
            )}
          </span>
          {row.meta && (
            <span className="flex-shrink-0 whitespace-nowrap text-default-muted tabular-nums" style={{ fontSize: 13 }}>
              {row.meta}
            </span>
          )}
        </ExternalLink>
      ))}
    </div>
  )
}
