import type { XmlElement } from "./svg-reader"
import type { WrittenData } from "./template"

/**
 * Takes out each `<text>` or `<tspan>` that is about the person's data when the account has none
 * of it: a "h total" with no hours before it says nothing. A text with no data in it stays.
 */
export function withoutBareTexts(root: XmlElement, written: readonly WrittenData[]): void {
  /** How many of the first n have a value. */
  const present = [0]
  for (const { found } of written) present.push(present.at(-1)! + (found ? 1 : 0))

  /** How many were written before this offset. They are in the order of the text. */
  const before = (offset: number): number => {
    let low = 0
    let high = written.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (written[middle]!.at < offset) low = middle + 1
      else high = middle
    }
    return low
  }
  const isBare = ({ start, end }: XmlElement): boolean => {
    const first = before(start + 1)
    const last = before(end)
    return last > first && present[last] === present[first]
  }

  const walk = (element: XmlElement): void => {
    element.children = element.children.filter(
      (child) => child.kind === "text" || !(child.name === "text" || child.name === "tspan") || !isBare(child)
    )
    for (const child of element.children) if (child.kind === "element") walk(child)
  }
  walk(root)
}
