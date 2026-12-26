import React from "react"
import { ART } from "../art"
import { fit } from "../lettering"
import { paint } from "../palette"
import type { SceneLanguage } from "../types"
import { Art } from "./Art"
import { Lettering } from "./Lettering"
import { Sand } from "./Sand"
import type { SceneShape } from "./SkyAndSea"

/** Board and stripe of each surfboard, from the most used language down. */
const BOARDS = [
  ["#ff6542", "#ffd95e"],
  ["#1f9fb4", "#fff8ea"],
  ["#ffd95e", "#ff6542"],
  ["#7b5cd6", "#ffd95e"],
  ["#ff9fb0", "#7b5cd6"],
  ["#2f8f5b", "#fff8ea"],
] as const

const TALLEST = 176
const SHORTEST = 74

export function shoreSize(shape: SceneShape, hasLanguages: boolean): { width: number; height: number } {
  return { width: shape === "wide" ? 846 : 420, height: hasLanguages ? 252 : 128 }
}

function Surfboard({
  language,
  colors,
  height,
  x,
  slot,
  ground,
  tilt,
}: {
  language: SceneLanguage
  colors: readonly [string, string]
  height: number
  /** Middle of the board. */
  x: number
  /** Room for the name. */
  slot: number
  ground: number
  tilt: number
}): React.ReactElement {
  const [, , boardWidth, boardHeight] = ART.board.viewBox
  const scale = height / boardHeight
  const name = fit("title", 18, 12, language.name, slot - 8)
  return (
    <>
      <g transform={`rotate(${tilt} ${x} ${ground})`}>
        <g transform={`translate(${x - (boardWidth * scale) / 2} ${ground - height}) scale(${scale})`}>
          <path
            d="M45 0c30 40 44 96 44 158 0 54-10 104-22 142H23C11 262 1 212 1 158 1 96 15 40 45 0z"
            fill={colors[0]}
          />
          <path d="M41 12h8v288h-8zM4 190h82l-3 24H7z" fill={colors[1]} />
        </g>
      </g>
      <ellipse cx={x} cy={ground + 2} rx={(boardWidth * scale) / 2 + 9} ry={9} style={{ fill: paint("grain") }} />
      <Lettering font="title" size={name.size} x={x} y={ground + 32} color="label" centered>
        {name.text}
      </Lettering>
    </>
  )
}

/** The end of the beach: a surfboard per language, and the toys that close the scene. */
export function Shore({ languages, shape }: { languages: SceneLanguage[]; shape: SceneShape }): React.ReactElement {
  const { width, height } = shoreSize(shape, languages.length > 0)
  const wide = shape === "wide"
  const ground = height - 52
  const left = wide ? 24 : 12
  const slot = Math.min(((wide ? 600 : 408) - left) / Math.max(1, languages.length), 150)
  const most = Math.max(1, ...languages.map((language) => language.share))
  return (
    <>
      <Sand width={width} height={height} seed={9} />
      {languages.map((language, i) => (
        <Surfboard
          key={language.name}
          language={language}
          colors={BOARDS[i % BOARDS.length]!}
          // The root, as in the waves: a language of 3% keeps a board one can see.
          height={SHORTEST + Math.sqrt(language.share / most) * (TALLEST - SHORTEST)}
          x={left + slot * (i + 0.5)}
          slot={slot}
          ground={ground}
          tilt={[-3, 2, -2, 3, -2, 2][i % 6]!}
        />
      ))}
      {wide ? (
        <>
          <Art
            name="parasol"
            className="sc-sway"
            x={668}
            y={height - (languages.length > 0 ? 226 : 122)}
            width={languages.length > 0 ? 146 : 84}
          />
          <Art name="castle" x={620} y={height - 88} width={76} />
          <Art name="bucket" x={792} y={height - 50} width={30} />
        </>
      ) : (
        languages.length === 0 && (
          <>
            <Art name="castle" x={40} y={height - 100} width={82} />
            <Art name="bucket" x={330} y={height - 66} width={42} />
          </>
        )
      )}
    </>
  )
}
