/** One-off shapes over the stage: drawn, moved with a transform and removed. */

const INK = "hsl(var(--foreground))"
const PAPERS = ["#67e8f9", "#f9a8d4", "#c4b5fd", "#6ee7b7", "#bef264", "#fcd34d"]

function spark(stage: HTMLElement, css: string, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const shape = document.createElement("i")
  shape.setAttribute("aria-hidden", "true")
  shape.style.cssText = `position:absolute;pointer-events:none;z-index:25;${css}`
  stage.append(shape)
  shape
    .animate(frames, { fill: "both", ...options })
    .finished.catch(() => {})
    .finally(() => shape.remove())
}

/** Short lines going out from where something landed. */
export function burst(stage: HTMLElement, x: number, y: number) {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.3
    const at = (distance: number, size: number) =>
      `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) rotate(${angle}rad) scaleX(${size})`
    spark(
      stage,
      `left:${x - 9}px;top:${y - 2}px;width:18px;height:5px;border-radius:3px;background:${INK}`,
      [{ transform: at(56, 1) }, { transform: at(104, 0) }],
      { duration: 340, easing: "ease-out" }
    )
  }
}

/** The copied line going to the README's address. */
export function pasteLine(stage: HTMLElement) {
  const line = stage.querySelector("[data-line]")?.getBoundingClientRect()
  const address = stage.querySelector("[data-address]")?.getBoundingClientRect()
  if (!line || !address) return
  const origin = stage.getBoundingClientRect()
  const [x, y] = [address.left - line.left, address.top - line.top]
  spark(
    stage,
    `left:${line.left - origin.left}px;top:${line.top - origin.top - 4}px;width:190px;height:26px;border-radius:9px;border:2px solid ${INK};background:#22d3ee`,
    [
      { transform: "scale(0.6)", opacity: 0 },
      { transform: "translateY(-14px) rotate(-3deg)", opacity: 1, offset: 0.2 },
      { transform: `translate(${x + 40}px, ${y - 10}px) rotate(4deg)`, opacity: 1, offset: 0.85 },
      { transform: `translate(${x}px, ${y}px) scale(0.5)`, opacity: 0 },
    ],
    { duration: 700, easing: "cubic-bezier(0.45, 0, 0.2, 1)" }
  )
}

/** Bits of sticker paper thrown up from the top of the README. */
export function cheer(stage: HTMLElement) {
  const address = stage.querySelector("[data-address]")?.getBoundingClientRect()
  if (!address) return
  const origin = stage.getBoundingClientRect()
  for (let i = 0; i < 18; i++) {
    const x = address.left - origin.left + (address.width * (i + 0.5)) / 18
    const drift = ((i * 37) % 60) - 30
    const up = 60 + ((i * 53) % 70)
    const turn = ((i * 71) % 360) - 180
    spark(
      stage,
      `left:${x}px;top:${address.top - origin.top}px;width:13px;height:13px;border-radius:${i % 3 ? 4 : 13}px;border:2px solid ${INK};background:${PAPERS[i % PAPERS.length]}`,
      [
        { transform: "scale(0)", easing: "cubic-bezier(0.1, 0.7, 0.4, 1)" },
        {
          transform: `translate(${drift}px, ${-up}px) rotate(${turn}deg)`,
          offset: 0.45,
          easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
        },
        { transform: `translate(${drift * 1.6}px, ${90}px) rotate(${turn * 2}deg) scale(0.4)`, opacity: 0 },
      ],
      { duration: 1000 + ((i * 29) % 300) }
    )
  }
}
