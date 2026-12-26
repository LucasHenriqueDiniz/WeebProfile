import React, { useId } from "react"
import type { WebsiteEntry } from "../../websites/types"
import { fit, wrap } from "../lettering"
import { paint } from "../palette"
import { Art } from "./Art"
import { Lettering } from "./Lettering"
import { Sand } from "./Sand"

/** Colours of a sign whose project has no picture. */
const PANELS = ["#1f9fb4", "#ff6542", "#7b5cd6", "#2f8f5b"]
const TILTS = [-1.6, 1.2, -1, 1.7]
const NAME = "#1c1633"
const SENTENCE = "#5a4a45"

export interface SignSize {
  width: number
  height: number
  /** The board itself, centred in the piece. */
  board: number
  picture: number
  /**
   * For a row of three or four on a phone, where a sign is some 90px wide: a bigger name,
   * on two lines, and no sentence, which nobody could read there.
   */
  compact: boolean
}

export function signSize(pieceWidth: number, compact: boolean): SignSize {
  if (compact) return { width: 200, height: 250, board: 180, picture: 122, compact }
  const board = Math.min(pieceWidth - 20, 320)
  const picture = Math.max(118, Math.round((board - 16) * 0.52))
  return { width: Math.round(pieceWidth), height: picture + 96, board, picture, compact }
}

export function Sign({ site, index, size }: { site: WebsiteEntry; index: number; size: SignSize }): React.ReactElement {
  const clip = `${useId()}photo`
  const { width, height, board, picture, compact } = size
  const left = (width - board) / 2
  const ground = height - 14
  const inner = board - 16
  const hasPicture = site.thumbnail !== null && site.thumbnail !== site.favicon
  const names = compact ? wrap("title", 33, site.title, inner, 2) : []
  const longest = names.length > 0 ? Math.min(...names.map((line) => fit("title", 33, 18, line, inner).size)) : 0
  const name = fit("title", 21, 15, site.title, inner - 2)
  const sentence = fit("body", 13.5, 12, site.description ?? "", inner - 2)

  return (
    <>
      <Sand width={width} height={height} seed={20 + index} />
      <ellipse cx={width / 2} cy={ground} rx={board * 0.4} ry={7} style={{ fill: paint("shadow") }} opacity={0.5} />
      <g className="sc-sway" style={{ animationDelay: `-${index * 1.3}s` }}>
        <g transform={`rotate(${TILTS[index % TILTS.length]} ${width / 2} ${ground})`}>
          <path
            d={`M${left + board * 0.25} 60V${ground}M${left + board * 0.75} 60V${ground}`}
            strokeWidth={9}
            strokeLinecap="round"
            style={{ stroke: paint("wood") }}
          />
          <rect
            x={left}
            y={8}
            width={board}
            height={picture + (compact ? 88 : 58)}
            rx={14}
            strokeWidth={4}
            style={{ fill: paint("sign"), stroke: paint("wood") }}
          />
          <clipPath id={clip}>
            <rect x={left + 8} y={16} width={inner} height={picture} rx={8} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            {hasPicture ? (
              <image
                href={site.thumbnail!}
                x={left + 8}
                y={16}
                width={inner}
                height={picture}
                preserveAspectRatio="xMidYMin slice"
              />
            ) : (
              <>
                <rect x={left + 8} y={16} width={inner} height={picture} fill={PANELS[index % PANELS.length]} />
                {site.favicon ? (
                  <image href={site.favicon} x={width / 2 - 28} y={16 + picture / 2 - 28} width={56} height={56} />
                ) : (
                  <Lettering font="title" size={72} x={width / 2} y={16 + picture / 2 + 25} color="#ffffff" centered>
                    {[...site.title][0]?.toUpperCase() ?? ""}
                  </Lettering>
                )}
              </>
            )}
          </g>
          {compact ? (
            names.map((line, i) => (
              <Lettering
                key={i}
                font="title"
                size={longest}
                x={width / 2}
                y={picture + (names.length === 1 ? 66 : 48 + i * 32)}
                color={NAME}
                centered
              >
                {fit("title", longest, longest, line, inner).text}
              </Lettering>
            ))
          ) : (
            <>
              <Lettering
                font="title"
                size={name.size}
                x={left + 10}
                y={picture + (sentence.text ? 38 : 47)}
                color={NAME}
              >
                {name.text}
              </Lettering>
              {sentence.text && (
                <Lettering font="body" size={sentence.size} x={left + 10} y={picture + 56} color={SENTENCE}>
                  {sentence.text}
                </Lettering>
              )}
            </>
          )}
        </g>
      </g>
      {index % 5 === 0 && <Art name="star" x={left - 6} y={2} width={30} />}
    </>
  )
}
