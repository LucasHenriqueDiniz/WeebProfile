/**
 * A scene is a stack of pieces that join edge to edge: the sky and the sea, the rows of
 * signs and the end of the beach. The card draws them all in one SVG; in a README each can
 * be an image of its own (Plugin.tiles), so every sign opens its project with one click.
 */

import React from "react"
import { safeHref, withDefaultScheme } from "../../utils/external-link"
import type { PluginTile } from "../shared/types/plugin"
import { Shore, shoreSize } from "./components/Shore"
import { Sign, signSize } from "./components/Sign"
import { SkyAndSea, sceneTitle, skyAndSeaSize, type SceneShape } from "./components/SkyAndSea"
import { paint, sceneCss } from "./palette"
import { BLEED, outline, type Corners } from "./shapes"
import type { SceneConfig, SceneData, SceneTime } from "./types"

interface Piece {
  /** What a screen reader says. */
  title: string
  href: string
  /** Pieces side by side in its row, itself included. */
  columns: number
  column: number
  row: number
  width: number
  height: number
  /** Where its sand starts: at the top, but for the sky. */
  ground: number
  element: React.ReactElement
}

/** A sixth surfboard leaves no room for the names on a narrow beach. */
const MOST_BOARDS = { wide: 6, narrow: 5 }

const WIDTH = { wide: 846, narrow: 420 }

/** How many signs go in each row: up to four, and never one alone when it can be avoided. */
export function signRows(count: number, most: number): number[] {
  const rows = Math.ceil(count / most)
  return Array.from({ length: rows }, (_, i) => Math.ceil((count - i) / rows))
}

/**
 * The pieces of the scene, top to bottom. `phone` is a README on a phone: the signs keep
 * the columns they have on a computer, because an image in a README has one width for both,
 * and are drawn for the size they end up with.
 */
function scenePieces(config: SceneConfig, data: SceneData, shape: SceneShape, phone = false): Piece[] {
  const sections = config.sections ?? []
  const pieces: Piece[] = []
  let row = 0

  if (sections.includes("scene_top")) {
    const total = data.weeks?.reduce((sum, count) => sum + count, 0)
    const text = config.scene_text?.trim()
    const link = config.scene_link?.trim()
    const year =
      total === undefined
        ? null
        : `${total.toLocaleString("en-US")} ${config.scene_year_text ?? "contributions in the last year"}`
    pieces.push({
      title: [sceneTitle(config, data), text?.replace(/\.$/, ""), year].filter(Boolean).join(". "),
      href: link ? (safeHref(withDefaultScheme(link)) ?? "") : "",
      columns: 1,
      column: 0,
      row: row++,
      ...sizeOf(skyAndSeaSize(shape)),
      ground: skyAndSeaSize(shape).height - 20,
      element: <SkyAndSea config={config} data={data} shape={shape} />,
    })
  }

  if (sections.includes("scene_projects")) {
    let index = 0
    for (const columns of signRows(data.projects.length, shape === "wide" || phone ? 4 : 2)) {
      const size = signSize(WIDTH[shape] / columns, phone && columns > 1)
      for (let column = 0; column < columns; column++) {
        const site = data.projects[index]!
        pieces.push({
          title: [site.title, site.description].filter(Boolean).join(": "),
          href: safeHref(site.url) ?? "",
          columns,
          column,
          row,
          width: size.width,
          height: size.height,
          ground: 0,
          element: <Sign site={site} index={index} size={size} />,
        })
        index++
      }
      row++
    }
  }

  const languages = sections.includes("scene_languages")
    ? data.languages.slice(0, Math.min(MOST_BOARDS[shape], Math.max(1, Number(config.scene_languages_max ?? 5) || 5)))
    : []
  // The end of the beach closes the corners, so it is there even without languages.
  if (pieces.length > 0 || languages.length > 0) {
    pieces.push({
      title:
        languages.length > 0 ? `Languages I use most: ${languages.map(({ name }) => name).join(", ")}` : "The beach",
      href: "",
      columns: 1,
      column: 0,
      row,
      ...sizeOf(shoreSize(shape, languages.length > 0)),
      ground: 0,
      element: <Shore languages={languages} shape={shape} />,
    })
  }
  return pieces
}

const sizeOf = ({ width, height }: { width: number; height: number }) => ({ width, height })

const TIMES: SceneTime[] = ["auto", "day", "night"]
const timeOf = (config: SceneConfig): SceneTime =>
  TIMES.includes(config.scene_time as SceneTime) ? config.scene_time! : "auto"

/** The width of the card's content: the default style has no padding. */
const CARD_WIDTH = { full: 830, half: 415 }

/** Every row with where it starts, and the height of them all, in the scene's own pixels. */
function stack(pieces: Piece[]): { tops: number[]; height: number } {
  const tops: number[] = []
  let height = 0
  for (const piece of pieces) {
    if (tops[piece.row] !== undefined) continue
    tops[piece.row] = height
    height += piece.height
  }
  return { tops, height }
}

export function sceneCardHeight(config: SceneConfig, data: SceneData, size: "half" | "full"): number {
  const shape = size === "full" ? "wide" : "narrow"
  return Math.ceil((stack(scenePieces(config, data, shape)).height * CARD_WIDTH[size]) / WIDTH[shape])
}

export function SceneCard({
  config,
  data,
  size,
}: {
  config: SceneConfig
  data: SceneData
  size: "half" | "full"
}): React.ReactElement {
  const shape = size === "full" ? "wide" : "narrow"
  const pieces = scenePieces(config, data, shape)
  const { tops, height } = stack(pieces)
  const clip = `${React.useId()}scene`
  return (
    <svg
      // The card is an XML document: without it this would be an unknown XHTML element.
      xmlns="http://www.w3.org/2000/svg"
      className="sc"
      role="img"
      aria-label={pieces.map((piece) => piece.title).join(". ")}
      viewBox={`0 0 ${WIDTH[shape]} ${height}`}
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <style>{sceneCss(timeOf(config), config.scene_animate !== false)}</style>
      <clipPath id={clip}>
        <path d={outline(WIDTH[shape], height, { top: "both", bottom: "both" })} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {/* At a fraction of a pixel the edges of two pieces let a line of the page through. */}
        <rect y={2} width={WIDTH[shape]} height={height - 2} style={{ fill: paint("sand") }} />
        {pieces.map((piece, i) => (
          // A nested <svg> cuts what a piece draws past its edges, as an image of its own does.
          <svg
            key={i}
            x={(piece.column * WIDTH[shape]) / piece.columns}
            y={tops[piece.row]}
            width={WIDTH[shape] / piece.columns}
            height={piece.height}
          >
            {piece.element}
          </svg>
        ))}
      </g>
    </svg>
  )
}

function PieceImage({ piece, corners, css }: { piece: Piece; corners: Corners; css: string }): React.ReactElement {
  const { width, height } = piece
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="sc"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      // The README gives the image a height that rarely falls on a whole pixel. Keeping the
      // proportion to the last fraction would leave that fraction empty, as a line.
      preserveAspectRatio="none"
    >
      <style>{css}</style>
      <clipPath id="edge">
        <path d={outline(width, height, corners)} />
      </clipPath>
      <g clipPath="url(#edge)">
        {/* The edges that join another piece are sand (outline has why it goes past them). */}
        <rect
          x={-BLEED}
          y={piece.ground - BLEED}
          width={width + 2 * BLEED}
          height={height - piece.ground + 2 * BLEED}
          style={{ fill: paint("sand") }}
        />
        {piece.element}
      </g>
    </svg>
  )
}

/** The pieces as images for a README, each drawn for a computer and a phone, by day and by night. */
export function sceneTiles(config: SceneConfig, data: SceneData): PluginTile[] {
  const wide = scenePieces(config, data, "wide")
  const narrow = scenePieces(config, data, "narrow", true)
  const lastRow = wide[wide.length - 1]?.row
  const time = timeOf(config)
  const css = (hour: "day" | "night"): string => sceneCss(time === "auto" ? hour : time, config.scene_animate !== false)

  return wide.map((piece, i) => {
    const side = piece.columns === 1 ? "both" : piece.column === 0 ? "left" : "right"
    const atEdge = piece.columns === 1 || piece.column === 0 || piece.column === piece.columns - 1
    const corners: Corners = {
      ...(piece.row === 0 && atEdge ? { top: side } : {}),
      ...(piece.row === lastRow && atEdge ? { bottom: side } : {}),
    }
    const draw = (from: Piece, hour: "day" | "night") => <PieceImage piece={from} corners={corners} css={css(hour)} />
    return {
      href: piece.href,
      title: piece.title,
      element: draw(piece, "day"),
      width: piece.width,
      height: piece.height,
      layout: "row",
      columns: piece.columns,
      variants: {
        narrow: draw(narrow[i]!, "day"),
        // A fixed hour has nothing else to show on a dark page.
        ...(time === "auto" ? { dark: draw(piece, "night"), "narrow-dark": draw(narrow[i]!, "night") } : {}),
      },
    }
  })
}
