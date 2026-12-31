import React from "react"
import type { CustomDrawing } from "./draw"

interface DrawingBoxProps {
  /** The engine's output: nothing else may go into this box's markup. */
  drawing: CustomDrawing
  /** Where the box goes. It changes nothing of what keeps the drawing inside it. */
  margin?: React.CSSProperties["margin"]
  style?: React.CSSProperties
}

/**
 * What holds a drawing in a card: it cuts what a filter paints around it and keeps what a blend
 * mode mixes to itself. Inline styles only: this folder is out of Tailwind's reach on purpose.
 */
export function DrawingBox({ drawing, margin = 0, style }: DrawingBoxProps): React.ReactElement {
  return (
    <div
      style={{
        boxSizing: "border-box",
        width: drawing.width,
        height: drawing.height,
        margin,
        padding: 0,
        overflow: "hidden",
        isolation: "isolate",
        position: "relative",
        // What a drawing writes in without a font of its own, in the terminal too
        fontFamily: "Poppins, sans-serif",
        ...style,
      }}
      dangerouslySetInnerHTML={{ __html: drawing.svg }}
    />
  )
}
