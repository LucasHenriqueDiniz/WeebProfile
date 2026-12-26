import React from "react"
import { paint } from "../palette"
import { scatter } from "../shapes"

interface GrainsProps {
  seed: number
  count: number
  width: number
  top: number
  bottom: number
}

export function Grains({ seed, count, width, top, bottom }: GrainsProps): React.ReactElement {
  return (
    <g style={{ fill: paint("grain") }}>
      {scatter(seed, count, width, top, bottom).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={[1.2, 1.6, 2.2][i % 3]} />
      ))}
    </g>
  )
}

/** Sand from edge to edge, the ground of every piece under the sea. */
export function Sand({ width, height, seed }: { width: number; height: number; seed: number }): React.ReactElement {
  return (
    <>
      <rect width={width} height={height} style={{ fill: paint("sand") }} />
      <Grains seed={seed} count={Math.round((width * height) / 2900)} width={width} top={5} bottom={height - 5} />
    </>
  )
}
