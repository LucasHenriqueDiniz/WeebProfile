import React from "react"
import { layOut, type SceneFont } from "../lettering"
import { paint, type Paint } from "../palette"

interface LetteringProps {
  font: SceneFont
  size: number
  /** Left edge, or the middle with `centered`. */
  x: number
  /** Baseline. */
  y: number
  children: string
  color: Paint | `#${string}`
  centered?: boolean
}

export function Lettering({ font, size, x, y, children, color, centered }: LetteringProps): React.ReactElement {
  const { glyphs, width } = layOut(font, children)
  const scale = size / 1000
  const left = centered ? x - (width * scale) / 2 : x
  return (
    <g
      transform={`translate(${left.toFixed(1)} ${y}) scale(${scale})`}
      style={{ fill: color.startsWith("#") ? color : paint(color as Paint) }}
    >
      {glyphs.map((glyph, i) =>
        "d" in glyph ? (
          <path key={i} transform={`translate(${glyph.x})`} d={glyph.d} />
        ) : (
          <text
            key={i}
            x={glyph.x}
            fontSize={900}
            fontWeight={800}
            fontFamily="system-ui, sans-serif"
            textLength={glyph.width}
            lengthAdjust="spacingAndGlyphs"
          >
            {glyph.text}
          </text>
        )
      )}
    </g>
  )
}
