import { DrawingError } from "./drawing-error"
import { MAX_ASPECT } from "./limits"
import { attributeOf } from "./svg-filter"
import type { XmlElement } from "./svg-reader"

export type ViewBox = [number, number, number, number]

const SIZE = /^\s*\+?(\d+(?:\.\d*)?|\.\d+)(?:px)?\s*$/

const sizeOf = (value: string | undefined) => Number(SIZE.exec(value ?? "")?.[1] ?? NaN)

/** From `viewBox`, or from a numeric `width` and `height` when there is none. */
export function viewBoxOf(root: XmlElement, line: number): ViewBox {
  const written = attributeOf(root, "viewBox")
  const box =
    written === undefined
      ? [0, 0, sizeOf(attributeOf(root, "width")), sizeOf(attributeOf(root, "height"))]
      : written
          .trim()
          .split(/[\s,]+/)
          .map(Number)
  const [, , width = 0, height = 0] = box
  if (box.length !== 4 || !box.every(Number.isFinite) || !(width > 0) || !(height > 0)) {
    throw new DrawingError("no_viewbox", { line })
  }
  if (height / width > MAX_ASPECT) throw new DrawingError("too_tall", { line })
  return box as ViewBox
}
