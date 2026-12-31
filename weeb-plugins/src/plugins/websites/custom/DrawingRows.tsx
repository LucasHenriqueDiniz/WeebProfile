import React from "react"
import { DrawingBox } from "../../shared/custom/DrawingBox"
import { TERMINAL_COLORS } from "../../shared/custom/terminal-colors"
import { DRAWING_GAP, drawingRows, type DrawnSite } from "./draw"

/**
 * The sites' drawings from edge to edge of the card. Inline styles only and no class names:
 * this folder is out of Tailwind's reach on purpose.
 */
export function DrawingRows({
  sites,
  width,
  style,
}: {
  sites: DrawnSite[]
  width: number
  style: "default" | "terminal"
}): React.ReactElement {
  const { rows } = drawingRows(
    sites.map((each) => each.shown),
    width
  )
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: DRAWING_GAP,
        width,
        // Half cards hold everything to the width of its container, which has 8px on each side
        maxWidth: "none",
        margin: "0 -8px",
        lineHeight: 0,
        ...(style === "terminal" ? (TERMINAL_COLORS as React.CSSProperties) : {}),
      }}
    >
      {rows.map((row, at) => (
        <div
          key={at}
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: DRAWING_GAP,
            height: row.height,
          }}
        >
          {row.drawings.map((drawing, index) => (
            <DrawingBox key={index} drawing={drawing} style={{ flexShrink: 0, maxWidth: "none" }} />
          ))}
        </div>
      ))}
    </div>
  )
}
