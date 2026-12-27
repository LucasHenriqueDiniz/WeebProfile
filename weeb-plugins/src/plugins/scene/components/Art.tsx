import React from "react"
import { ART } from "../art"

interface ArtProps {
  name: keyof typeof ART
  x: number
  y: number
  width: number
  /** Animation class (palette.ts). */
  className?: string
  style?: React.CSSProperties
}

/** One drawing of art.ts, by its left, top and width. */
export function Art({ name, x, y, width, className, style }: ArtProps): React.ReactElement {
  const { viewBox, markup } = ART[name]
  const scale = Number((width / viewBox[2]!).toFixed(4))
  return (
    <g className={className} style={style}>
      <g
        transform={`translate(${x} ${y}) scale(${scale}) translate(${-viewBox[0]!} ${-viewBox[1]!})`}
        dangerouslySetInnerHTML={{ __html: markup }}
      />
    </g>
  )
}
