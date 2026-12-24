/**
 * The parts of a page whose code is still coming while the page is in use (components/loading/Later).
 *
 * A page whose code is missing is reloaded, to get the new names after a deploy (src/main.tsx).
 * Not for a part: by then the person can have changed a card, and the reload would throw it away.
 */
let onTheWay = 0

export function partOnTheWay(code: Promise<unknown>) {
  onTheWay++
  const over = () => {
    onTheWay--
  }
  code.then(over, over)
}

export const hasPartOnTheWay = () => onTheWay > 0
