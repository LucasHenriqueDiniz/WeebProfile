import type { SceneTime } from "./types"

const DAY = {
  sky1: "#79cdea",
  sky2: "#d8f5f1",
  name: "#1c1633",
  text: "#1c1633",
  sea1: "#1d8fb8",
  sea2: "#2fb0c9",
  sea3: "#66cfd8",
  foam: "#ffffff",
  sand: "#f6d9a4",
  grain: "#e9c184",
  wet: "#dcb67c",
  shadow: "#c99a5c",
  sign: "#fff8ea",
  wood: "#b0713d",
  cloud: "#ffffff",
  label: "#1c1633",
}

const NIGHT: Record<keyof typeof DAY, string> = {
  sky1: "#12123a",
  sky2: "#4a3f86",
  name: "#ffffff",
  text: "#e6e2ff",
  sea1: "#123a6b",
  sea2: "#1b5585",
  sea3: "#2f7a9c",
  foam: "#bfeaf2",
  sand: "#8a7196",
  grain: "#765f86",
  wet: "#665178",
  shadow: "#5b4870",
  sign: "#fff3dc",
  wood: "#7d4c33",
  cloud: "#7a6fb8",
  label: "#ffffff",
}

export type Paint = keyof typeof DAY

/** The colour of the scene's hour, set by the variables below. */
export const paint = (name: Paint): string => `var(--sc-${name})`

const variables = (palette: Record<Paint, string>): string =>
  Object.entries(palette)
    .map(([name, color]) => `--sc-${name}:${color}`)
    .join(";")

const HOURS = {
  day: `.sc{${variables(DAY)}}.sc-night{display:none}.sc-day{display:inline}`,
  night: `.sc{${variables(NIGHT)}}.sc-day{display:none}.sc-night{display:inline}`,
}

/**
 * Only for readers who did not ask for less motion: without the media query's support the
 * scene stays still, which is the safe way to fail.
 */
const MOTION = `@media (prefers-reduced-motion:no-preference){
.sc-cloud{animation:sc-cloud 26s ease-in-out infinite alternate}@keyframes sc-cloud{to{transform:translateX(46px)}}
.sc-sea2{animation:sc-sea2 7s ease-in-out infinite alternate}@keyframes sc-sea2{from{transform:translateX(-22px)}to{transform:translateX(22px)}}
.sc-sea3{animation:sc-sea3 5s ease-in-out infinite alternate}@keyframes sc-sea3{from{transform:translate(18px,-2px)}to{transform:translate(-18px,5px)}}
.sc-boat{animation:sc-boat 4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}@keyframes sc-boat{from{transform:translateY(-3px) rotate(-4deg)}to{transform:translateY(4px) rotate(4deg)}}
.sc-walk{animation:sc-walk 16s ease-in-out infinite}@keyframes sc-walk{0%,8%,96%,100%{transform:translateX(0)}46%,56%{transform:translateX(var(--sc-walk))}}
.sc-leg{animation:sc-leg .32s ease-in-out infinite alternate}.sc-leg:nth-child(2){animation-delay:-.16s}@keyframes sc-leg{to{transform:translateY(-7px)}}
.sc-arm{animation:sc-arm 1.6s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:100% 100%}@keyframes sc-arm{to{transform:rotate(9deg)}}
.sc-sway{animation:sc-sway 6s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}@keyframes sc-sway{from{transform:rotate(-1.4deg)}to{transform:rotate(1.4deg)}}
.sc-star{animation:sc-star 3s ease-in-out infinite alternate}@keyframes sc-star{to{opacity:.25}}
}`

export function sceneCss(time: SceneTime, animate: boolean): string {
  const hour = time === "auto" ? `${HOURS.day}@media (prefers-color-scheme: dark){${HOURS.night}}` : HOURS[time]
  return animate ? hour + MOTION : hour
}
