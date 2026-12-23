/**
 * Scaling audit (DEV and CI): does a card shown smaller than its size look the same in Safari
 * and in Chrome?
 *
 * WebKit does not reduce what it paints as a layer of its own inside an SVG image, so a card in
 * a narrow README came out cut and with its bars over the text (issue #191). The rule that
 * works around it is src/renderer/safari-scaling.ts. This shows every section in an <img> at the
 * widths of a phone, a sidebar and the card itself, in both engines, and compares the pictures
 * in blocks of 10px: letters are drawn a little differently by each, a missing piece is not.
 *
 * Usage:
 *   pnpm --filter @weeb/svg-generator audit:scaling
 *   pnpm --filter @weeb/svg-generator audit:scaling -- --plugin=github --shots=out/
 *   pnpm --filter @weeb/svg-generator audit:scaling -- --without-rule   (what it catches)
 *
 * Needs the browsers of playwright-core: `pnpm exec playwright-core install chromium webkit`.
 */

process.env.TZ = "UTC"

import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { chromium, webkit, type Browser, type Page } from "playwright-core"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { normalizeConfig } from "../src/config/config-loader.js"
import { generateSvg } from "../src/generator/svg-generator.js"
import { safariScalingCss } from "../src/renderer/safari-scaling.js"

const SIZES = ["half", "full"] as const
const STYLES = ["default", "terminal"] as const
const WIDTHS = [330, 500, 830]
const BLOCK = 10
/** How far the mean gray of a block may be from the other engine's, of 255. */
const BLOCK_TOLERANCE = 40
/** The share of blocks that may be further than that: letters, and nothing else, get there. */
const CARD_TOLERANCE = 0.02

interface Card {
  name: string
  svg: string
  width: number
  height: number
}

const argument = (name: string) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
const only = argument("plugin")?.split(",")
const shots = argument("shots")
const withoutRule = process.argv.includes("--without-rule")

// The pictures of the example data are links, which an SVG in an <img> does not load.
const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#a63"/></svg>')}`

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
          const { svg, width, height } = await generateSvg(config)
          const pictures = svg.replace(/(src|href)="https?:\/\/[^"]+"/g, `$1="${PICTURE}"`)
          list.push({
            name: `${plugin}/${id} ${style} ${size}`,
            svg: withoutRule ? pictures.replace(safariScalingCss(width, height), "") : pictures,
            width,
            height,
          })
        }
      }
    }
  }
  return list
}

/** Every card on one page, each at a place of its own that is the same in both engines. */
function sheet(list: Card[], width: number): { html: string; boxes: Array<{ x: number; y: number; h: number }> } {
  const columns = Math.max(1, Math.floor(1680 / (width + 10)))
  const bottoms = Array.from({ length: columns }, () => 0)
  const boxes = list.map((card) => {
    const column = bottoms.indexOf(Math.min(...bottoms))
    const box = { x: column * (width + 10), y: bottoms[column]!, h: Math.round((card.height * width) / card.width) }
    bottoms[column]! += box.h + 10
    return box
  })
  const images = list.map(({ svg }, i) => {
    const { x, y, h } = boxes[i]!
    const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
    return `<img src="${src}" style="left:${x}px;top:${y}px;width:${width}px;height:${h}px">`
  })
  const style = `html,body{margin:0;background:#fff;height:${Math.max(...bottoms)}px}img{position:absolute}`
  return { html: `<!doctype html><style>${style}</style>${images.join("")}`, boxes }
}

async function photograph(browser: Browser, html: string): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width: 1680, height: 900 }, colorScheme: "light" })
  await page.setContent(html, { waitUntil: "load" })
  // WebKit may paint an SVG before the pictures inside it are decoded, and not again by itself.
  for (const display of ["none", "block"]) {
    await page.evaluate(`document.body.style.display = "${display}"`)
    await page.waitForTimeout(400)
  }
  const picture = await page.screenshot({ fullPage: true })
  await page.close()
  return picture
}

/** The share of each card's blocks that differ. A string: tsx's helpers do not exist there. */
const COMPARE = `async ([first, second, boxes, width, block, tolerance]) => {
  const read = async (png) => {
    const image = new Image()
    image.src = "data:image/png;base64," + png
    await image.decode()
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height })
    const context = canvas.getContext("2d", { willReadFrequently: true })
    context.drawImage(image, 0, 0)
    return context
  }
  const [a, b] = [await read(first), await read(second)]
  const gray = (context, x, y) => {
    const { data } = context.getImageData(x, y, block, block)
    let sum = 0
    for (let i = 0; i < data.length; i += 4) sum += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]
    return sum / (data.length / 4)
  }
  return boxes.map(({ x, y, h }) => {
    let differ = 0, total = 0
    for (let top = 0; top + block <= h; top += block)
      for (let left = 0; left + block <= width; left += block, total++)
        if (Math.abs(gray(a, x + left, y + top) - gray(b, x + left, y + top)) > tolerance) differ++
    return total ? differ / total : 0
  })
}`

const list = await cards()
const browsers = [
  await chromium.launch().catch(() => chromium.launch({ channel: "chrome" })),
  await webkit.launch(),
] as const
const judge: Page = await browsers[0].newPage()
const failures: string[] = []
if (shots) mkdirSync(shots, { recursive: true })

for (const width of WIDTHS) {
  // A half card is 415px: at 830 it would be shown larger than it is.
  const shown = list.filter((card) => card.width >= width)
  for (let start = 0; start < shown.length; start += 40) {
    const batch = shown.slice(start, start + 40)
    const { html, boxes } = sheet(batch, width)
    const [chrome, safari] = await Promise.all(browsers.map((browser) => photograph(browser, html)))
    if (shots) {
      writeFileSync(join(shots, `${width}-${start}-chrome.png`), chrome!)
      writeFileSync(join(shots, `${width}-${start}-safari.png`), safari!)
    }
    const shares = (await judge.evaluate(
      `(${COMPARE})(${JSON.stringify([chrome!.toString("base64"), safari!.toString("base64"), boxes, width, BLOCK, BLOCK_TOLERANCE])})`
    )) as number[]
    shares.forEach((share, i) => {
      if (share > CARD_TOLERANCE)
        failures.push(`${batch[i]!.name} at ${width}px: ${(share * 100).toFixed(1)}% of it differs`)
    })
  }
}

await Promise.all(browsers.map((browser) => browser.close()))
console.log(failures.join("\n"))
console.log(`${list.length} cards at ${WIDTHS.join(", ")}px, Chrome and WebKit: ${failures.length} differ`)
process.exit(failures.length > 0 ? 1 : 0)
