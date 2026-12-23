/**
 * DefaultGrid - Grid para estilo default
 */

import React from "react"
import { ImageComponent } from "../../utils/image"
import type { GridItemProps } from "../types"
import { useItemCascade, withCascade } from "../animations"

/**
 * Cell heights: 100px, and the first cell two rows and the gap between them. Fixed, so the
 * image cannot size the row: with `h-full` on an auto-height cell the image took its own
 * aspect ratio, and a portrait first image grew the grid by 58px past the card's height
 * (measured 18/11/2026, Chrome 158, Firefox 150, WebKit 26.4).
 */
export const DEFAULT_GRID_CELL = 100
export const DEFAULT_GRID_GAP = 4
export const DEFAULT_GRID_HEIGHT = 2 * DEFAULT_GRID_CELL + DEFAULT_GRID_GAP

function GridItem({ image, title, value, subtitle, index }: GridItemProps & { index: number }): React.ReactElement {
  return (
    <div
      className={`relative overflow-hidden rounded-lg min-w-0 w-auto min-h-100 
      ${index === 0 ? "col-span-2 row-span-2" : ""}`}
      style={{ height: index === 0 ? DEFAULT_GRID_HEIGHT : DEFAULT_GRID_CELL }}
    >
      <div
        className={`w-full h-full
        ${index === 0 ? "image-square-container-200" : "image-square-container-100"}`}
      >
        <ImageComponent
          url64={image}
          alt={title}
          className="image-square"
          width={index === 0 ? 200 : 100}
          height={index === 0 ? 200 : 100}
        />
      </div>
      {/* A gradient, not a gray band: the cover shows down to its edge and the text still reads. */}
      <div
        className="favorite-overlay"
        style={{
          alignItems: "flex-end",
          minHeight: 0,
          padding: index === 0 ? "32px 10px 8px" : "18px 7px 5px",
          background: "linear-gradient(to top, rgba(0,0,0,.86), rgba(0,0,0,.62) 55%, rgba(0,0,0,0))",
        }}
      >
        {/* min-w-0: without it a long title sets the width, and the image's edge cuts it with no "…". */}
        <div className="flex flex-col min-w-0">
          <p
            className="font-semibold truncate"
            style={index === 0 ? { fontSize: 15, lineHeight: "20px" } : { fontSize: 11, lineHeight: "15px" }}
          >
            {title}
          </p>
          {/* A small cover has room for two lines: the artist says more than the plays. */}
          {(index === 0 ? [subtitle, value] : [subtitle ?? value]).filter(Boolean).map((line, i) => (
            <p
              key={i}
              className="truncate"
              style={index === 0 ? { fontSize: 13, lineHeight: "18px" } : { fontSize: 11, lineHeight: "15px" }}
            >
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Beside the big cover in a full card: the cover, and its text next to it instead of over it. */
function WideItem({ image, title, value, subtitle }: GridItemProps): React.ReactElement {
  return (
    <div className="flex items-center gap-3 min-w-0" style={{ height: DEFAULT_GRID_CELL }}>
      <div className="flex-shrink-0 image-square-container-100">
        <ImageComponent url64={image} alt={title} className="image-square" width={100} height={100} />
      </div>
      <div className="flex flex-col min-w-0">
        <p className="font-semibold text-default-text truncate" style={{ fontSize: 15, lineHeight: "22px" }}>
          {title}
        </p>
        {subtitle && (
          <p className="text-default-muted truncate" style={{ fontSize: 13, lineHeight: "20px" }}>
            {subtitle}
          </p>
        )}
        <p className="text-default-muted truncate" style={{ fontSize: 13, lineHeight: "20px" }}>
          {value}
        </p>
      </div>
    </div>
  )
}

interface DefaultGridProps {
  data: GridItemProps[]
  size?: "half" | "full"
}

export function DefaultGrid({ data, size = "full" }: DefaultGridProps): React.ReactElement {
  // Limitar dados baseado no tamanho
  let limitedData = data
  if (data.length > 5 && size === "half") {
    limitedData = data.slice(0, 5)
  } else if (data.length > 13 && size === "full") {
    limitedData = data.slice(0, 13)
  }

  const cascade = useItemCascade(limitedData.length)
  // Up to five in a full card left its right half empty: they take all of it.
  if (size === "full" && limitedData.length <= 5) {
    const [first, ...rest] = limitedData
    return (
      <div
        className={withCascade("grid w-full", cascade)}
        style={{
          gridTemplateColumns: `${DEFAULT_GRID_HEIGHT}px minmax(0, 1fr) minmax(0, 1fr)`,
          columnGap: 20,
          rowGap: DEFAULT_GRID_GAP,
          ...cascade?.style,
        }}
      >
        {first && (
          <div style={{ gridRow: "1 / span 2" }}>
            <GridItem index={0} {...first} />
          </div>
        )}
        {rest.map((item, index) => (
          <WideItem key={`grid-item-${index}`} {...item} />
        ))}
      </div>
    )
  }
  return (
    <div className={withCascade("grid grid-cols-8 gap-1 half:grid-cols-4 grid-rows-2", cascade)} style={cascade?.style}>
      {limitedData.map((item, index) => (
        <GridItem key={`grid-item-${index}`} index={index} {...item} />
      ))}
    </div>
  )
}
