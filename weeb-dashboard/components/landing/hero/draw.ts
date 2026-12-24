const OUT = "cubic-bezier(0.2, 0.9, 0.3, 1.25)"

type Kind = "text" | "picture" | "bar" | "column"

const FROM: Record<Kind, Keyframe> = {
  text: { opacity: 0, transform: "translateY(8px)" },
  picture: { opacity: 0, transform: "scale(0.5) rotate(-8deg)" },
  bar: { transform: "scaleX(0)", transformOrigin: "left" },
  column: { transform: "scaleY(0)", transformOrigin: "bottom" },
}

/** The pieces of a card, in reading order: its lines, pictures, bars and columns. */
function pieces(root: ParentNode, found: { element: Element; kind: Kind }[] = []) {
  for (const element of root.children) {
    const style = element.getAttribute("style") ?? ""
    // A pattern behind the rest: it is there from the start.
    if (/background-image/.test(style)) continue
    const painted = /background/.test(style) || /\bbg-/.test(element.getAttribute("class") ?? "")
    const text = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
    if (element.hasAttribute("data-week")) found.push({ element, kind: "text" })
    else if (element.tagName === "IMG" || (element.tagName === "svg" && !element.querySelector("[data-week]")))
      found.push({ element, kind: "picture" })
    else if (painted && element.childElementCount === 0 && !text)
      found.push({ element, kind: /height:\d/.test(style) && !/width:/.test(style) ? "column" : "bar" })
    else if (text || (painted && element.tagName === "SPAN")) found.push({ element, kind: "text" })
    else pieces(element, found)
  }
  return found
}

/** Counts a number up to what it says, in its own format: "1,842", "78 h", "3.5 h". */
function countUp(element: Element, delay: number, time: number) {
  const node = [...element.childNodes].find(
    (child) => child.nodeType === Node.TEXT_NODE && /\d/.test(child.textContent ?? "")
  )
  const full = node?.textContent ?? ""
  const match = full.match(/^(\D{0,2})([\d,]+(?:\.\d+)?)(.*)$/s)
  if (!node || !match) return
  const [, before, digits, after] = match
  const target = Number(digits.replace(/,/g, ""))
  const decimals = digits.split(".")[1]?.length ?? 0
  const start = performance.now() + delay
  const tick = (now: number) => {
    const part = Math.min(1, Math.max(0, (now - start) / time))
    if (part === 1 || !element.isConnected) {
      node.textContent = full
      return
    }
    const value = target * (1 - (1 - part) ** 3)
    node.textContent =
      before +
      value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) +
      after
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

/** How long a card takes to draw itself, from its title to its last piece. */
export const DRAW_TIME = 1000

/** Draws a card that is already in place: the title, then each piece of it, one after the other. */
export function drawCard(root: ShadowRoot) {
  const all = pieces(root)
  const gap = Math.min(70, (DRAW_TIME - 350) / Math.max(1, all.length))
  all.forEach(({ element, kind }, index) => {
    const delay = index * gap
    element.animate([FROM[kind], { opacity: 1, transform: "none", transformOrigin: FROM[kind].transformOrigin }], {
      delay,
      duration: 350,
      easing: kind === "picture" ? OUT : "ease-out",
      fill: "backwards",
    })
    if (kind === "text") countUp(element, delay, 600)
  })
}
