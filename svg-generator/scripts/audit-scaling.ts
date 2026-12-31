/**
 * Scaling audit (DEV and CI): is a card whole in Safari when it is not shown at its own size?
 *
 * WebKit does not reduce what it paints as a layer of its own inside an SVG image, so a card in
 * a narrow README came out cut and with its bars over the text (issue #191). The rule that
 * works around it is src/renderer/safari-scaling.ts. Every section, in both styles and sizes,
 * and every tile, at the two pixels per point of a phone or a Mac:
 *
 *   - reduced to the width of a phone and of a sidebar, WebKit has to draw what Chrome draws,
 *     compared in blocks of 10px. Each engine has its own letters and line heights, so a block
 *     may be up to 3px away; a piece that is missing or at another scale is not.
 *   - half as large again, each of the two has to draw the card it draws at its own size (issue
 *     #199: Chrome cut it there).
 *   - with no height written, as in a README, the <img> has to take the card's proportion, at the
 *     card's own width and at half a column.
 *   - at the card's own width, the rule has to change nothing one can see in what WebKit draws,
 *     in light and in dark.
 *
 * Usage:
 *   pnpm --filter @weeb/svg-generator audit:scaling
 *   pnpm --filter @weeb/svg-generator audit:scaling --plugin=github --shots=scaling-shots
 *   pnpm --filter @weeb/svg-generator audit:scaling --without-rule   (what it catches)
 *
 * --shots keeps the pictures of the cards that differ. Needs Chrome, the one people have: the
 * Chromium of playwright-core is months behind, and #199 did not happen in it. And the WebKit of
 * playwright-core: `pnpm exec playwright-core install webkit`.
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
const DENSITY = 2
const PAGE_WIDTH = 1700
const ENLARGED = 1.5
/** Where a page of cards ends: the browser does not decode a picture of any size. */
const TALLEST = 2500
const BLOCK = 10
/** How far a block may be from where the other engine draws it, in px. */
const SHIFT = 3
/**
 * How far the mean gray of a block may be from the other engine's, of 255, and the share of a
 * card's blocks that may be further. On 23/12/2026 the most was 3.7%, in a terminal list with
 * emoji, which WebKit draws larger. Without the rule 201 of the 1090 pictures were over 5%, up
 * to 68%: the others have little that WebKit paints as a layer.
 */
const BLOCK_TOLERANCE = 16
const CARD_TOLERANCE = 0.05
/**
 * The same, of any block of a card at its own size, between WebKit with and without the rule.
 * The rule makes the card a layer there too, at a scale of 1, and its edges come out a little
 * different: on 26/12/2026 in 30 of the 920 pictures, by 8 at most. In a card the rule had left
 * blank, the block furthest off was never under 55.
 */
const OWN_SIZE_TOLERANCE = 10

interface Card {
  name: string
  svg: string
  /** The same card without the rule. */
  bare: string
  width: number
  height: number
  isTile: boolean
}

/** A card in an <img> of that width. */
interface Shown {
  card: Card
  width: number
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

/**
 * The card as the audit draws it: with its pictures inside, and without the rule beside it. A card
 * made only of drawings is plain SVG, which has no HTML for the rule to work around: it is compared
 * all the same.
 */
function drawable(name: string, svg: string, width: number, height: number, isTile: boolean): Card {
  const whole = svg.replace(/(src|href)="https?:\/\/[^"]+"/g, `$1="data:image/png;base64,${PIXEL}"`)
  const bare = whole.replace(safariScalingCss(width, height), "")
  if (bare === whole && whole.includes("<foreignObject"))
    throw new Error(`${name} does not have the rule of ${width}x${height}`)
  return { name, svg: withoutRule ? bare : whole, bare, width, height, isTile }
}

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
          })
          const name = `${plugin}/${id} ${style} ${size}`
          const result = await generateSvg({ ...config, tiles: true })
          const errors = Object.entries((result as { _debug?: { pluginsErrors: object } })._debug?.pluginsErrors ?? {})
          if (errors.length > 0) throw new Error(`${name} was not drawn: ${JSON.stringify(errors)}`)
          list.push(drawable(name, result.svg, result.width, result.height, false))
          result.tiles?.forEach((tile, i) => {
            list.push(drawable(`${name} tile ${i + 1}`, tile.svg, tile.width, tile.height, true))
          })
        }
      }
    }
  }
  if (list.length === 0) throw new Error(`No plugin named ${only?.join(", ")}`)
  return list
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Sheet {
  shown: Shown[]
  boxes: Box[]
  height: number
}

/** The cards laid out on pages, each at a place that is the same in both engines. */
function sheets(list: Shown[]): Sheet[] {
  if (list.length === 0) return []
  const columnWidth = Math.max(...list.map(({ width }) => width)) + 10
  const columns = Math.max(1, Math.floor(PAGE_WIDTH / columnWidth))
  const pages: Array<Sheet & { bottoms: number[] }> = []
  for (const shown of list) {
    let page = pages.at(-1)
    if (!page || page.height > TALLEST) {
      page = { shown: [], boxes: [], height: 0, bottoms: Array.from({ length: columns }, () => 0) }
      pages.push(page)
    }
    const { card, width: w } = shown
    const column = page.bottoms.indexOf(Math.min(...page.bottoms))
    const box = { x: column * columnWidth, y: page.bottoms[column]!, w, h: Math.round((card.height * w) / card.width) }
    page.shown.push(shown)
    page.boxes.push(box)
    page.bottoms[column]! += box.h + 10
    page.height = Math.max(...page.bottoms)
  }
  return pages
}

async function photograph(
  browser: Browser,
  { shown, boxes, height }: Sheet,
  scheme: "light" | "dark",
  svgOf = (card: Card) => card.svg,
  zoom = 1
): Promise<string> {
  const viewport = { width: Math.ceil(PAGE_WIDTH / zoom), height: 900 }
  const page = await browser.newPage({ viewport, colorScheme: scheme, deviceScaleFactor: DENSITY * zoom })
  const images = shown.map(({ card }, i) => {
    const { x, y, w, h } = boxes[i]!
    const src = `data:image/svg+xml;base64,${Buffer.from(svgOf(card)).toString("base64")}`
    return `<img src="${src}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">`
  })
  const background = scheme === "dark" ? "#0d1117" : "#fff"
  const style = `:root{color-scheme:${scheme}}html,body{margin:0;background:${background};height:${height}px}img{position:absolute}`
  await page.setContent(`<!doctype html><style>${style}</style>${images.join("")}`, { waitUntil: "load" })
  const broken = (await page.evaluate(`[...document.images].findIndex((image) => !image.naturalWidth)`)) as number
  if (broken >= 0) throw new Error(`${shown[broken]!.card.name} is not an image the browser can read`)
  // WebKit may paint an SVG before the pictures inside it are decoded, and not again by itself.
  for (const display of ["none", "block"]) {
    await page.evaluate(`document.body.style.display = "${display}"`)
    await page.waitForTimeout(400)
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
    return image
  }
  const [a, b] = [await read(first), await read(second)]
  // The mean gray of any block of a box, from sums that start at its corner
  const means = (image, { x, y, w, h }) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h })
    const context = canvas.getContext("2d", { willReadFrequently: true })
    context.drawImage(image, x, y, w, h, 0, 0, w, h)
    const { data } = context.getImageData(0, 0, w, h)
    const sums = new Float64Array((w + 1) * (h + 1))
    for (let top = 0, i = 0; top < h; top++)
      for (let left = 0, row = 0; left < w; left++, i += 4) {
        row += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]
        sums[(top + 1) * (w + 1) + left + 1] = sums[top * (w + 1) + left + 1] + row
      }
    const at = (left, top) => sums[top * (w + 1) + left]
    return (left, top) =>
      (at(left + block, top + block) - at(left, top + block) - at(left + block, top) + at(left, top)) / block ** 2
  }
  return boxes.map((box) => {
    const { x, y, w, h } = box
    const [one, other] = [means(a, box), means(b, box)]
    const isNear = (left, top) => {
      const gray = one(left, top)
      for (let dy = Math.max(-shift, -top); dy <= Math.min(shift, h - block - top); dy++)
        for (let dx = Math.max(-shift, -left); dx <= Math.min(shift, w - block - left); dx++)
          if (Math.abs(gray - other(left + dx, top + dy)) <= tolerance) return true
      return false
    }
    let differ = 0, total = 0
    for (let top = 0; top + block <= h; top += block)
      for (let left = 0; left + block <= w; left += block, total++) if (!isNear(left, top)) differ++
    const share = total ? differ / total : 0
    if (share <= limit || !keep) return { share }
    const canvas = Object.assign(document.createElement("canvas"), { width: w * 2 + 10, height: h })
    const context = canvas.getContext("2d")
    context.drawImage(a, x, y, w, h, 0, 0, w, h)
    context.drawImage(b, x, y, w, h, w + 10, 0, w, h)
    return { share, picture: canvas.toDataURL("image/png").split(",")[1] }
  })
}`

const list = await cards()
const chrome = await chromium.launch({ channel: "chrome" })
const safari = await webkit.launch()
const failures: string[] = []
if (shots) mkdirSync(shots, { recursive: true })

async function compare(
  { shown, boxes }: Sheet,
  where: (shown: Shown) => string,
  [first, second]: string[],
  { shift, tolerance, limit }: { shift: number; tolerance: number; limit: number }
) {
  const scaled = boxes.map(({ x, y, w, h }) => ({ x: x * DENSITY, y: y * DENSITY, w: w * DENSITY, h: h * DENSITY }))
  const area = { boxes: scaled, block: BLOCK * DENSITY, shift: shift * DENSITY }
  const input = JSON.stringify({ first, second, ...area, tolerance, limit, keep: !!shots })
  const judge = await chrome.newPage()
  const results = (await judge.evaluate(`(${COMPARE})(${input})`)) as Array<{ share: number; picture?: string }>
  // One page for each: the pictures of the last one stay in memory until it closes.
  await judge.close()
  results.forEach(({ share, picture }, i) => {
    if (share <= limit) return
    const title = `${shown[i]!.card.name}, ${where(shown[i]!)}`
    failures.push(`${title}: ${(share * 100).toFixed(1)}% of it differs`)
    if (shots && picture) {
      writeFileSync(join(shots, `${title.replace(/[^a-z0-9]+/gi, "-")}.png`), Buffer.from(picture, "base64"))
    }
  })
}

const whole = list.filter((card) => !card.isTile)

// Everything below gives each picture its height. A README does not (issue #221).
for (let start = 0; start < list.length; start += 40) {
  const batch = list.slice(start, start + 40)
  const page = await safari.newPage({ viewport: { width: 846, height: 900 } })
  const images = batch.flatMap(({ svg }) => {
    const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
    return [`<img src="${src}">`, `<img width="50%" src="${src}">`]
  })
  await page.setContent(`<!doctype html><style>body{margin:0}img{display:block}</style>${images.join("")}`)
  const sizes = (await page.evaluate(
    `[...document.images].map((image) => [image.getBoundingClientRect().width, image.getBoundingClientRect().height])`
  )) as Array<[number, number]>
  await page.close()
  sizes.forEach(([width, height], i) => {
    const card = batch[Math.floor(i / 2)]!
    const right = i % 2 ? 423 : card.width
    if (Math.abs(width - right) <= 1 && Math.abs(height - (right * card.height) / card.width) <= 1) return
    failures.push(
      `${card.name}: WebKit gives the <img> ${width}x${height}, and the file is ${card.width}x${card.height}`
    )
  })
}
const at = (shown: Card[], width: (card: Card) => number): Shown[] =>
  shown.map((card) => ({ card, width: Math.round(width(card)) }))
const scaled = [
  at(whole, () => 330),
  // A half card is 415px: at 500 it is not reduced.
  at(
    whole.filter(({ width }) => width > 500),
    () => 500
  ),
  at(
    list.filter((card) => card.isTile),
    ({ width }) => width * 0.6
  ),
]
for (const sheet of scaled.flatMap(sheets)) {
  const pictures = await Promise.all([chrome, safari].map((browser) => photograph(browser, sheet, "light")))
  const limits = { shift: SHIFT, tolerance: BLOCK_TOLERANCE, limit: CARD_TOLERANCE }
  await compare(sheet, ({ width }) => `Chrome and WebKit at ${width}px`, pictures, limits)
}

for (const sheet of sheets(at(whole, ({ width }) => width * ENLARGED))) {
  // The same page from closer: every card at its own size, on the same pixels of the picture.
  const boxes = sheet.shown.map(({ card }, i) => {
    const { x, y } = sheet.boxes[i]!
    return { x: x / ENLARGED, y: y / ENLARGED, w: card.width, h: card.height }
  })
  const own = { shown: sheet.shown, boxes, height: sheet.height / ENLARGED }
  for (const [name, browser] of [
    ["Chrome", chrome],
    ["WebKit", safari],
  ] as const) {
    const pictures = await Promise.all([
      photograph(browser, sheet, "light"),
      photograph(browser, own, "light", undefined, ENLARGED),
    ])
    const limits = { shift: SHIFT, tolerance: BLOCK_TOLERANCE, limit: CARD_TOLERANCE }
    await compare(sheet, ({ width }) => `${name} at ${width}px and at its own size`, pictures, limits)
  }
}

for (const sheet of sheets(at(list, ({ width }) => width))) {
  for (const scheme of ["light", "dark"] as const) {
    // WebKit answers a dark page at random inside an image (docs/agents/themes.md)
    const fixed = (svg: string) => (scheme === "dark" ? svg.replaceAll("(prefers-color-scheme: dark)", "all") : svg)
    const versions = [(card: Card) => fixed(card.bare), (card: Card) => fixed(card.svg)]
    const pictures = await Promise.all(versions.map((version) => photograph(safari, sheet, scheme, version)))
    if (pictures[0] === pictures[1]) continue
    const limits = { shift: 0, tolerance: OWN_SIZE_TOLERANCE, limit: 0 }
    await compare(sheet, () => `WebKit without and with the rule, ${scheme}`, pictures, limits)
  }
}

const versions = `Chrome ${chrome.version()} and WebKit ${safari.version()}`
await Promise.all([chrome.close(), safari.close()])
if (failures.length > 0) console.log(failures.join("\n"))
console.log(`${whole.length} cards and ${list.length - whole.length} tiles in ${versions}: ${failures.length} differ`)
process.exit(failures.length > 0 ? 1 : 0)
