/**
 * Scaling audit (DEV and CI): is a card whole in Safari when it is shown smaller than its size?
 *
 * WebKit does not reduce what it paints as a layer of its own inside an SVG image, so a card in
 * a narrow README came out cut and with its bars over the text (issue #191). The rule that
 * works around it is src/renderer/safari-scaling.ts. Every section, in both styles and sizes:
 *
 *   - reduced to the width of a phone and of a sidebar, WebKit has to draw what Chrome draws,
 *     compared in blocks of 10px. Each engine has its own letters and line heights, so a block
 *     may be up to 3px away; a piece that is missing or at another scale is not.
 *   - at the card's own width, the rule has to change nothing that WebKit draws, in light and
 *     in dark.
 *
 * Usage:
 *   pnpm --filter @weeb/svg-generator audit:scaling
 *   pnpm --filter @weeb/svg-generator audit:scaling --plugin=github --shots=scaling-shots
 *   pnpm --filter @weeb/svg-generator audit:scaling --without-rule   (what it catches)
 *
 * --shots keeps the pictures of the cards that differ. Needs the browsers of playwright-core:
 * `pnpm exec playwright-core install chromium webkit`.
 */

process.env.TZ = "UTC"

import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { chromium, webkit, type Browser } from "playwright-core"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { normalizeConfig } from "../src/config/config-loader.js"
import { generateSvg } from "../src/generator/svg-generator.js"
import { safariScalingCss } from "../src/renderer/safari-scaling.js"

const SIZES = ["half", "full"] as const
const STYLES = ["default", "terminal"] as const
const REDUCED = [330, 500]
const BLOCK = 10
/** How far a block may be from where the other engine draws it, in px. */
const SHIFT = 3
/**
 * How far the mean gray of a block may be from the other engine's, of 255, and the share of a
 * card's blocks that may be further. On 23/12/2026 the most was 1.6%, and without the rule 254
 * of the 630 reduced cards were over 2%: the others have little that WebKit paints as a layer.
 */
const BLOCK_TOLERANCE = 16
const CARD_TOLERANCE = 0.025

interface Card {
  name: string
  svg: string
  /** The same card without the rule. */
  bare: string
  width: number
  height: number
}

const argument = (name: string) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
const only = argument("plugin")?.split(",")
const shots = argument("shots")
const withoutRule = process.argv.includes("--without-rule")

// One color for every cover and avatar: the example data links to the real ones, and what this
// compares does not depend on another site.
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
globalThis.fetch = async () =>
  new Response(Buffer.from(PIXEL, "base64"), { headers: { "content-type": "image/png", "content-length": "70" } })

async function cards(): Promise<Card[]> {
  const list: Card[] = []
  for (const [plugin, { sections }] of Object.entries(PLUGINS_METADATA)) {
    if (only && !only.includes(plugin)) continue
    for (const { id } of sections) {
      for (const style of STYLES) {
        for (const size of SIZES) {
          const config = normalizeConfig({
            style,
            size,
            plugins: { [plugin]: { enabled: true, sections: [id], username: "preview" } as never },
            pluginsOrder: [plugin],
            dev: true,
            animations: process.env.TEMP_ANIM === "1",
          })
          const { svg, width, height } = await generateSvg(config)
          const whole = svg.replace(/(src|href)="https?:\/\/[^"]+"/g, `$1="data:image/png;base64,${PIXEL}"`)
          const bare = whole.replace(safariScalingCss(width, height), "")
          list.push({
            name: `${plugin}/${id} ${style} ${size}`,
            svg: withoutRule ? bare : whole,
            bare,
            width,
            height,
          })
        }
      }
    }
  }
  return list
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Cards on one page, each at a place that is the same in both engines. */
function sheet(list: Card[], width: number | "own", svgOf = (card: Card) => card.svg) {
  const widthOf = (card: Card) => (width === "own" ? card.width : width)
  const columnWidth = Math.max(...list.map(widthOf)) + 10
  const bottoms = Array.from({ length: Math.max(1, Math.floor(1700 / columnWidth)) }, () => 0)
  const boxes = list.map((card): Box => {
    const column = bottoms.indexOf(Math.min(...bottoms))
    const w = widthOf(card)
    const box = { x: column * columnWidth, y: bottoms[column]!, w, h: Math.round((card.height * w) / card.width) }
    bottoms[column]! += box.h + 10
    return box
  })
  const images = list.map((card, i) => {
    const { x, y, w, h } = boxes[i]!
    const src = `data:image/svg+xml;base64,${Buffer.from(svgOf(card)).toString("base64")}`
    return `<img src="${src}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">`
  })
  return { images: images.join(""), height: Math.max(...bottoms), boxes }
}

async function photograph(browser: Browser, { images, height }: ReturnType<typeof sheet>, scheme: "light" | "dark") {
  const page = await browser.newPage({ viewport: { width: 1700, height: 900 }, colorScheme: scheme })
  const background = scheme === "dark" ? "#0d1117" : "#fff"
  const style = `:root{color-scheme:${scheme}}html,body{margin:0;background:${background};height:${height}px}img{position:absolute}`
  await page.setContent(`<!doctype html><style>${style}</style>${images}`, { waitUntil: "load" })
  // WebKit may paint an SVG before the pictures inside it are decoded, and not again by itself.
  for (const display of ["none", "block"]) {
    await page.evaluate(`document.body.style.display = "${display}"`)
    await page.waitForTimeout(process.env.TEMP_ANIM === "1" && display === "block" ? 9000 : 400)
  }
  const picture = await page.screenshot({ fullPage: true })
  await page.close()
  return picture.toString("base64")
}

/**
 * The share of each box that differs between two pictures, and the two side by side for the
 * boxes over the limit. A string: the helpers tsx adds to a function do not exist in the page.
 */
const COMPARE = `async ({ first, second, boxes, block, shift, tolerance, limit, keep }) => {
  const read = async (png) => {
    const image = new Image()
    image.src = "data:image/png;base64," + png
    await image.decode()
    const { width, height } = image
    const canvas = Object.assign(document.createElement("canvas"), { width, height })
    const context = canvas.getContext("2d", { willReadFrequently: true })
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, width, height)
    // Sums from the corner, to get the mean of any block in four reads
    const sums = new Float64Array((width + 1) * (height + 1))
    for (let y = 0, i = 0; y < height; y++)
      for (let x = 0, row = 0; x < width; x++, i += 4) {
        row += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]
        sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row
      }
    const at = (x, y) => sums[Math.max(0, Math.min(height, y)) * (width + 1) + Math.max(0, Math.min(width, x))]
    const mean = (x, y) =>
      (at(x + block, y + block) - at(x, y + block) - at(x + block, y) + at(x, y)) / (block * block)
    return { canvas, mean }
  }
  const [a, b] = [await read(first), await read(second)]
  const near = (x, y) => {
    const gray = a.mean(x, y)
    for (let dy = -shift; dy <= shift; dy++)
      for (let dx = -shift; dx <= shift; dx++) if (Math.abs(gray - b.mean(x + dx, y + dy)) <= tolerance) return true
    return false
  }
  return boxes.map(({ x, y, w, h }) => {
    let differ = 0, total = 0
    for (let top = 0; top + block <= h; top += block)
      for (let left = 0; left + block <= w; left += block, total++) if (!near(x + left, y + top)) differ++
    const share = total ? differ / total : 0
    if (share <= limit || !keep) return { share }
    const canvas = Object.assign(document.createElement("canvas"), { width: w * 2 + 10, height: h })
    const context = canvas.getContext("2d")
    context.drawImage(a.canvas, x, y, w, h, 0, 0, w, h)
    context.drawImage(b.canvas, x, y, w, h, w + 10, 0, w, h)
    return { share, picture: canvas.toDataURL("image/png").split(",")[1] }
  })
}`

const list = await cards()
const chrome = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }))
const safari = await webkit.launch()
const judge = await chrome.newPage()
const failures: string[] = []
for (const [n, b] of [
  ["chrome", chrome],
  ["webkit", safari],
  ["firefox", await (await import("playwright-core")).firefox.launch()],
] as const) {
  const pg = await b.newPage()
  console.log("SUPPORTS", n, await pg.evaluate('CSS.supports("margin-trim", "block")'))
}
if (process.env.TEMP_FUTURE === "1") {
  for (let start = 0; start < list.length; start += 40) {
    const batch = list.slice(start, start + 40)
    const on = (c: Card) => c.svg.replace("@supports (margin-trim: block)", "@supports (display: block)")
    const pages = [sheet(batch, 330, (c) => c.bare), sheet(batch, 330, on)]
    const pictures = await Promise.all(pages.map((x) => photograph(chrome, x, "light")))
    await compare(batch, "Chrome with the rule on, 330", pages[1]!.boxes, pictures, {
      shift: 1,
      tolerance: 8,
      limit: 0.005,
    })
  }
  console.log("FUTURE", list.length, failures.length, failures.slice(0, 20).join("\n"))
  process.exit(0)
}
if (shots) mkdirSync(shots, { recursive: true })

const _hoist = 0
async function compare(
  batch: Card[],
  where: string,
  boxes: Box[],
  pictures: string[],
  { shift, tolerance, limit }: { shift: number; tolerance: number; limit: number }
) {
  const [first, second] = pictures
  const input = JSON.stringify({ first, second, boxes, block: BLOCK, shift, tolerance, limit, keep: !!shots })
  const results = (await judge.evaluate(`(${COMPARE})(${input})`)) as Array<{ share: number; picture?: string }>
  results.forEach(({ share, picture }, i) => {
    if (share <= limit) return
    const { name } = batch[i]!
    failures.push(`${name}, ${where}: ${(share * 100).toFixed(1)}% of it differs`)
    if (shots && picture) {
      const file = `${name} ${where}`.replace(/[^a-z0-9]+/gi, "-")
      writeFileSync(join(shots, `${file}.png`), Buffer.from(picture, "base64"))
    }
  })
}

for (let start = 0; start < list.length; start += 40) {
  const batch = list.slice(start, start + 40)
  for (const width of REDUCED) {
    // A half card is 415px: at 500 it is not reduced.
    const reduced = batch.filter((card) => card.width > width)
    if (reduced.length === 0) continue
    const page = sheet(reduced, width)
    const pictures = await Promise.all([chrome, safari].map((browser) => photograph(browser, page, "light")))
    const limits = { shift: SHIFT, tolerance: BLOCK_TOLERANCE, limit: CARD_TOLERANCE }
    await compare(reduced, `Chrome and WebKit at ${width}px`, page.boxes, pictures, limits)
  }
  for (const scheme of ["light", "dark"] as const) {
    // WebKit answers a dark page at random inside an image (docs/agents/themes.md)
    const fixed = (svg: string) => (scheme === "dark" ? svg.replaceAll("(prefers-color-scheme: dark)", "all") : svg)
    const pages = [sheet(batch, "own", (card) => fixed(card.bare)), sheet(batch, "own", (card) => fixed(card.svg))]
    const pictures = await Promise.all(pages.map((page) => photograph(safari, page, scheme)))
    if (pictures[0] === pictures[1]) continue
    const limits = { shift: 0, tolerance: 0.5, limit: 0 }
    await compare(batch, `WebKit without and with the rule, ${scheme}`, pages[1]!.boxes, pictures, limits)
  }
}

await Promise.all([chrome.close(), safari.close()])
if (failures.length > 0) console.log(failures.join("\n"))
console.log(
  `${list.length} cards, reduced to ${REDUCED.join(" and ")}px and at their own size: ${failures.length} differ`
)
process.exit(failures.length > 0 ? 1 : 0)
