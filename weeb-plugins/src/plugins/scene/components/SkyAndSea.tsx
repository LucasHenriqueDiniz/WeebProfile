import React, { useId } from "react"
import { fit, paragraph, textWidth } from "../lettering"
import { paint } from "../palette"
import { scatter, smooth, swell } from "../shapes"
import type { SceneConfig, SceneData } from "../types"
import { Art } from "./Art"
import { Lettering } from "./Lettering"
import { Grains } from "./Sand"

/** "wide" is a README column or a two-column card, "narrow" a phone or a one-column card. */
export type SceneShape = "wide" | "narrow"

const SHAPES = {
  wide: {
    width: 846,
    height: 420,
    sun: { x: 742, y: 78, r: 46 },
    clouds: [
      { x: 516, y: 26, scale: 0.8 },
      { x: 636, y: 104, scale: 0.5 },
    ],
    title: { size: 78, min: 40, x: 38, y: 96, max: 600 },
    text: { size: 21, x: 42, y: 134, step: 28, max: 580, lines: 2 },
    year: { size: 26, label: 16, x: 40, y: 31 },
    sea: 286,
    crest: 178,
    beach: 348,
    boat: 36,
  },
  narrow: {
    width: 420,
    height: 540,
    sun: { x: 354, y: 222, r: 36 },
    clouds: [
      { x: 170, y: 196, scale: 0.5 },
      { x: 30, y: 206, scale: 0.42 },
    ],
    title: { size: 58, min: 34, x: 24, y: 74, max: 374 },
    text: { size: 21, x: 26, y: 108, step: 27, max: 372, lines: 3 },
    year: { size: 28, label: 18, x: 22, y: 36 },
    sea: 352,
    crest: 262,
    beach: 464,
    boat: 30,
  },
} as const

export const skyAndSeaSize = (shape: SceneShape): { width: number; height: number } => SHAPES[shape]

/** The crest of each week. The root keeps a quiet week visible beside a very busy one. */
function crests(weeks: number[], width: number, sea: number, crest: number): Array<[number, number]> {
  const highest = Math.max(1, ...weeks)
  const last = Math.max(1, weeks.length - 1)
  return weeks.map((count, i) => [-10 + (i * (width + 20)) / last, sea - Math.sqrt(count / highest) * (sea - crest)])
}

export const sceneTitle = (config: SceneConfig, data: SceneData): string =>
  config.scene_title?.trim() || `Hi, I'm ${data.username}`

/** A new moon of radius 1 around 0,0. */
const MOON = "M-.342 -.94A1 1 0 1 1 -.94 .342A.8 .8 0 1 0 -.342 -.94Z"

const CLOUD = "M30 60a22 22 0 0 1 4-43 36 36 0 0 1 66-6 28 28 0 0 1 44 16 18 18 0 0 1 6 33Z"

export function SkyAndSea({
  config,
  data,
  shape,
}: {
  config: SceneConfig
  data: SceneData
  shape: SceneShape
}): React.ReactElement {
  const sky = `${useId()}sky`
  const s = SHAPES[shape]
  const { width, height, sun, sea, beach } = s
  const weeks = data.weeks && data.weeks.length > 1 ? data.weeks : [0, 0]
  const points = crests(weeks, width, sea, s.crest)
  const surface = smooth(points)
  const boat = points[Math.min(s.boat, points.length - 1)]!
  const title = fit("title", s.title.size, s.title.min, sceneTitle(config, data), s.title.max)
  const lines = paragraph("body", s.text.size, config.scene_text ?? "", s.text.max, s.text.lines)
  // A star right behind a letter reads as a full stop.
  const writing = { right: s.text.x + s.text.max, top: s.title.y - 66, bottom: s.text.y + lines.length * s.text.step }
  const stars = scatter(11, 90, width, 8, 210).filter(
    ([x, y]) => x > writing.right || y < writing.top || y > writing.bottom
  )
  const total = (data.weeks ?? []).reduce((sum, count) => sum + count, 0).toLocaleString("en-US")
  const labelX = s.year.x + textWidth("title", s.year.size, total) + 10
  const label = fit(
    "body",
    s.year.label,
    11,
    config.scene_year_text ?? "contributions in the last year",
    width - labelX - (shape === "wide" ? 200 : 20)
  )

  return (
    <>
      <linearGradient id={sky} x2="0" y2="1">
        <stop style={{ stopColor: paint("sky1") }} />
        <stop offset="1" style={{ stopColor: paint("sky2") }} />
      </linearGradient>
      <rect width={width} height={height * 0.8} fill={`url(#${sky})`} />
      <g className="sc-day">
        <circle cx={sun.x} cy={sun.y} r={sun.r * 1.45} fill="#fff3b8" opacity={0.55} />
        <circle cx={sun.x} cy={sun.y} r={sun.r} fill="#ffe071" />
      </g>
      <g className="sc-night">
        {stars.map(([x, y], i) => (
          <circle
            key={i}
            className="sc-star"
            style={{ animationDelay: `-${(i * 0.7) % 6}s` }}
            cx={x}
            cy={y}
            r={[1, 1.4, 2][i % 3]}
            fill="#fff"
          />
        ))}
        <path d={MOON} transform={`translate(${sun.x} ${sun.y}) scale(${sun.r})`} fill="#fff6d6" />
      </g>
      {s.clouds.map((cloud, i) => (
        <g key={i} className="sc-cloud" style={{ animationDuration: `${26 + i * 8}s` }}>
          <path
            transform={`translate(${cloud.x} ${cloud.y}) scale(${cloud.scale})`}
            d={CLOUD}
            style={{ fill: paint("cloud") }}
            opacity={0.85}
          />
        </g>
      ))}

      <path d={`${surface}V${height}H-10Z`} style={{ fill: paint("sea1") }} />
      <path d={surface} fill="none" strokeWidth={5} strokeLinecap="round" style={{ stroke: paint("foam") }} />
      <path className="sc-sea2" d={swell(sea + 42, 5, 74, width, height)} style={{ fill: paint("sea2") }} />
      <Art name="boat" className="sc-boat" x={boat[0] - 34} y={boat[1] - 50} width={54} />

      <Lettering font="title" size={title.size} x={s.title.x} y={s.title.y} color="name">
        {title.text}
      </Lettering>
      {lines.map((line, i) => (
        <Lettering key={i} font="body" size={s.text.size} x={s.text.x} y={s.text.y + i * s.text.step} color="text">
          {line}
        </Lettering>
      ))}
      {data.weeks && (
        <>
          <Lettering font="title" size={s.year.size} x={s.year.x} y={sea + s.year.y} color="#ffffff">
            {total}
          </Lettering>
          <Lettering font="body" size={label.size} x={labelX} y={sea + s.year.y - 1} color="#ffffff">
            {label.text}
          </Lettering>
        </>
      )}

      <g className="sc-sea3">
        <path d={swell(beach - 14, 7, 150, width, height, 20)} style={{ fill: paint("sea3") }} />
        <path d={swell(beach - 3, 7, 150, width, height, 20)} style={{ fill: paint("foam") }} opacity={0.9} />
      </g>
      <path d={swell(beach + 6, 5, 190, width, height)} style={{ fill: paint("wet") }} />
      <path d={swell(beach + 14, 5, 190, width, height)} style={{ fill: paint("sand") }} />
      <Grains seed={4} count={shape === "wide" ? 40 : 20} width={width} top={beach + 24} bottom={height - 4} />
      {shape === "wide" ? (
        <>
          <Art name="palm" className="sc-sway" x={width - 176} y={height - 232} width={170} />
          <Art name="ball" x={width - 238} y={height - 50} width={42} />
          <Art name="star" x={40} y={height - 36} width={28} />
          <Art
            name="crab"
            className="sc-walk"
            style={{ "--sc-walk": "330px" } as React.CSSProperties}
            x={150}
            y={height - 86}
            width={104}
          />
        </>
      ) : (
        <>
          <Art name="star" x={24} y={height - 40} width={26} />
          <Art name="parasol" className="sc-sway" x={312} y={height - 146} width={100} />
          <Art
            name="crab"
            className="sc-walk"
            style={{ "--sc-walk": "140px" } as React.CSSProperties}
            x={70}
            y={height - 78}
            width={92}
          />
        </>
      )}
    </>
  )
}
