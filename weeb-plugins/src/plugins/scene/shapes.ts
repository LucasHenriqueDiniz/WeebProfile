/** Paths of the water and the sand. */

type Point = readonly [x: number, y: number]

/** A curve through the points, flat at each of them. */
export function smooth(points: Point[]): string {
  let d = `M${points[0]![0].toFixed(1)} ${points[0]![1].toFixed(1)}`
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!
    const [x1, y1] = points[i]!
    const middle = ((x0 + x1) / 2).toFixed(1)
    d += `C${middle} ${y0.toFixed(1)} ${middle} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return d
}

/** Waves of the same size from edge to edge, filled down to `bottom`. Wider than the scene, to slide. */
export function swell(y: number, height: number, length: number, width: number, bottom: number, offset = 0): string {
  const count = Math.ceil(((width + 160) / length) * 2) + 2
  const points = Array.from(
    { length: count },
    (_, i): Point => [-60 + (i * length) / 2 + offset, y + (i % 2 ? height : -height)]
  )
  return `${smooth(points)}V${bottom}H-80Z`
}

/** Where each of `count` specks goes: scattered, and the same on every generation. */
export function scatter(seed: number, count: number, width: number, top: number, bottom: number): Point[] {
  let state = seed
  const next = (): number => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
  next()
  return Array.from(
    { length: count },
    (): Point => [Math.round(8 + next() * (width - 16)), Math.round(top + next() * (bottom - top))]
  )
}

export interface Corners {
  top?: "both" | "left" | "right"
  bottom?: "both" | "left" | "right"
}

/** How far a piece goes on past its own edges. */
export const BLEED = 4

/**
 * What of a piece shows: all of it but the corners that are the scene's own. The other edges
 * go on past the image, because the browser softens an edge that falls in the middle of a
 * pixel, and between two pieces that is a line of the page.
 */
export function outline(width: number, height: number, { top, bottom }: Corners, radius = 28): string {
  const at = (side: "left" | "right", corners?: string): number => (corners === "both" || corners === side ? radius : 0)
  const [tl, tr, br, bl] = [at("left", top), at("right", top), at("right", bottom), at("left", bottom)]
  const b = BLEED
  return (
    `M${-b} ${tl || -b}${tl ? `H0A${tl} ${tl} 0 0 1 ${tl} 0V${-b}` : ""}` +
    `H${tr ? width - tr : width + b}${tr ? `V0A${tr} ${tr} 0 0 1 ${width} ${tr}H${width + b}` : ""}` +
    `V${br ? height - br : height + b}${br ? `H${width}A${br} ${br} 0 0 1 ${width - br} ${height}V${height + b}` : ""}` +
    `H${bl || -b}${bl ? `V${height}A${bl} ${bl} 0 0 1 0 ${height - bl}H${-b}` : ""}Z`
  )
}
