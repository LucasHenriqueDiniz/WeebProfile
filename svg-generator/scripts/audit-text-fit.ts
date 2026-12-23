/**
 * Text fit audit (DEV ONLY): does any text of a section leave the card, or get cut?
 *
 * audit:heights compares calculateHeight() with the height drawn. This one renders the whole
 * SVG with the data real accounts bring (long names, one item, many, none, zeros, big numbers)
 * and reports, per section, style, size and variant:
 *
 *   - diff: the card's height minus its 24px pad minus what is drawn. Negative cuts the card.
 *     The github_repo terminal hands in 24px less by design (github_repo/section-heights.test.ts).
 *   - textx, texty: text past the card, or past a box that clips it, with no "…".
 *   - squeezed: text shrunk to nothing beside something that would not give way.
 *   - overlap: two texts drawn over each other.
 *
 * Usage:
 *   pnpm --filter @weeb/svg-generator audit:text
 *   pnpm --filter @weeb/svg-generator audit:text -- --plugin=github --variant=long --json=fit.json
 */

process.env.TZ = "UTC"

import { writeFileSync } from "node:fs"
import { chromium } from "playwright-core"
import { PluginManager } from "@weeb/weeb-plugins/plugins"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { normalizeConfig } from "../src/config/config-loader.js"
import { generateSvg } from "../src/generator/svg-generator.js"

type Size = "half" | "full"
type Style = "default" | "terminal"

const NAME =
  /^(name|title|username|displayname|artist|album|track|description|bio|company|location|subtitle|text|label|message|repo|repository|nameWithOwner|login)$/i
const LONG_NAME = "Kono Subarashii Sekai ni Shukufuku wo! Kurenai Densetsu"
const LONG_REPO = "antoinebou12/yugioh-tournament-deck-builder"
const LONG_LOGIN = "montgomery-featherstonehaugh-the-3rd-39"
/** Arrays a chart is drawn from: a calendar with one week is not a shorter calendar. */
const SERIES = /(contributionDays|weeks|calendar|history|days|hours|series|points|stats?$)/i

/** Rebuilds the data, each value passed through `change` with the key it sits under. */
function walk(value: any, key: string, change: (value: any, key: string) => any): any {
  if (Array.isArray(value))
    return change(
      value.map((item) => walk(item, key, change)),
      key
    )
  if (value && typeof value === "object")
    return change(Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, k, change)])), key)
  return change(value, key)
}

const isList = (value: any, key: string): value is any[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  typeof value[0] === "object" &&
  !Array.isArray(value[0]) &&
  !SERIES.test(key)

const VARIANTS: Record<string, (data: any) => any> = {
  mock: (data) => data,
  one: (data) => walk(data, "", (v, k) => (isList(v, k) ? v.slice(0, 1) : v)),
  none: (data) => walk(data, "", (v, k) => (isList(v, k) ? [] : v)),
  many: (data) => walk(data, "", (v, k) => (isList(v, k) && v.length < 40 ? [...v, ...v, ...v, ...v] : v)),
  zero: (data) => walk(data, "", (v, k) => (typeof v === "number" && !/(year|level|max|id)$/i.test(k) ? 0 : v)),
  big: (data) =>
    walk(data, "", (v, k) =>
      Number.isInteger(v) && v > 0 && v < 1e6 && !/(year|level|id|perc|rat|score|size|time|date|day|rank|max)/i.test(k)
        ? v * 1234
        : v
    ),
  long: (data) =>
    walk(data, "", (v, k) => {
      if (typeof v !== "string" || v === "" || !NAME.test(k) || /^(https?:|\d{4}-)/.test(v)) return v
      if (/^(repo|repository|nameWithOwner)$/i.test(k)) return LONG_REPO
      return /^(login|username)$/i.test(k) ? LONG_LOGIN : LONG_NAME
    }),
}

// A string, not a function: tsx's esbuild wraps named functions in a __name helper that does
// not exist in the page.
const MEASURE = `(() => {
  const svg = document.querySelector("svg#svg-main"), W = +svg.getAttribute("width"), H = +svg.getAttribute("height")
  const o = svg.getBoundingClientRect(), k = o.width / W
  const root = svg.querySelector("foreignObject > div")
  const container = root.querySelector(".default-container, .terminal-container") || root
  const issues = []
  const texts = []
  const vis = (e) => { const s = getComputedStyle(e); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 }
  const tag = (e) => { const c = (e.getAttribute && e.getAttribute("class") || "").slice(0, 60); return e.tagName.toLowerCase() + "." + c }
  const rel = (r) => ({ l: (r.left - o.left) / k, t: (r.top - o.top) / k, r: (r.right - o.left) / k, b: (r.bottom - o.top) / k })
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let n
  while ((n = walk.nextNode())) {
    const txt = n.textContent.trim(); const p = n.parentElement
    // Bars are blocks clipped on purpose.
    if (!txt || /^[█░▓▒]+$/.test(txt) || p.closest("style,defs,title") || !vis(p)) continue
    const range = document.createRange(); range.selectNodeContents(n)
    const rects = [...range.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5)
    if (!rects.length) continue
    // the box each ancestor lets through
    let box = { l: 0, t: 0, r: W, b: H }, ellipsis = false
    for (let a = p; a && a !== svg; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (s.overflowX !== "visible" || s.overflowY !== "visible") {
        const b = rel(a.getBoundingClientRect())
        const cb = { l: Math.max(box.l, b.l), t: Math.max(box.t, b.t), r: Math.min(box.r, b.r), b: Math.min(box.b, b.b) }
        if (s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none") { ellipsis = true }
        if (a !== root && a.parentElement !== svg) box = cb
      }
    }
    for (const r0 of rects) {
      const r = rel(r0)
      const h = r.b - r.t
      if (!ellipsis) {
        if (r.r > box.r + 1.5 || r.l < box.l - 1.5) issues.push({ k: "textx", v: +(Math.max(r.r - box.r, box.l - r.l)).toFixed(1), txt: txt.slice(0, 40), el: tag(p) })
        // glyph box is ~70% of the line box: only a real cut counts
        if (r.b - box.b > h * 0.22 || box.t - r.t > h * 0.22) issues.push({ k: "texty", v: +(Math.max(r.b - box.b, box.t - r.t)).toFixed(1), txt: txt.slice(0, 40), el: tag(p) })
      } else {
        if (box.r <= box.l + 6) issues.push({ k: "squeezed", v: +(box.r - box.l).toFixed(1), txt: txt.slice(0, 40), el: tag(p) })
        const vh = Math.min(r.b, box.b) - Math.max(r.t, box.t)
        if (vh > 2 && vh < h * 0.75) issues.push({ k: "texty", v: +(h - vh).toFixed(1), txt: txt.slice(0, 40), el: tag(p) })
      }
      const c = { l: Math.max(r.l, box.l), t: Math.max(r.t, box.t), r: Math.min(r.r, box.r), b: Math.min(r.b, box.b), txt, p }
      if (c.r - c.l > 1 && c.b - c.t > 3) {
        texts.push(c)
      }
    }
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]
    if (a.p === b.p || a.p.closest("svg") !== svg || b.p.closest("svg") !== svg) continue
    const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t)
    if (w > 2 && h > Math.min(a.b - a.t, b.b - b.t) * 0.45) issues.push({ k: "overlap", v: +w.toFixed(1), txt: a.txt.slice(0, 24) + " x " + b.txt.slice(0, 24) })
  }
  const cr = rel(container.getBoundingClientRect())
  return { height: H, drawn: +(cr.b - cr.t).toFixed(1), issues }
})()`

const args = process.argv.slice(2)
const option = (key: string): string | undefined => args.find((a) => a.startsWith(`--${key}=`))?.slice(key.length + 3)

async function main(): Promise<void> {
  const manager = PluginManager.getInstance()
  const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH
  const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" })
  const page = await browser.newPage({ viewport: { width: 860, height: 800 } })
  await page.route("**/*", (route) => (route.request().url().startsWith("http") ? route.abort() : route.continue()))
  const rows: Array<Record<string, unknown>> = []

  try {
    for (const [name, metadata] of Object.entries(PLUGINS_METADATA)) {
      if (option("plugin") && option("plugin") !== name) continue
      const plugin = manager.get(name)!
      const fetchData = plugin.fetchData
      for (const { id: section } of metadata.sections) {
        if (option("section") && option("section") !== section) continue
        for (const [variant, change] of Object.entries(VARIANTS)) {
          if (option("variant") && option("variant") !== variant) continue
          plugin.fetchData = async (config, _dev, secrets) =>
            change(structuredClone(await fetchData(config, true, secrets)))
          for (const size of ["half", "full"] as Size[]) {
            for (const style of ["default", "terminal"] as Style[]) {
              const { svg, height } = await generateSvg(
                normalizeConfig({
                  style,
                  size,
                  plugins: { [name]: { enabled: true, sections: [section], username: "x" } },
                  dev: true,
                  hideTerminalHeader: true,
                })
              )
              if (height === 0) continue // the section draws nothing for this data
              await page.setContent(`<!DOCTYPE html><meta charset="utf-8"><body style="margin:0">${svg}</body>`)
              await page.evaluate("document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(r)))")
              const { drawn, issues } = (await page.evaluate(MEASURE)) as { drawn: number; issues: unknown[] }
              const diff = +(height - 24 - drawn).toFixed(1)
              const row = { plugin: name, section, style, size, variant, height, drawn, diff, issues }
              rows.push(row)
              if (diff < -0.6 || diff > 2 || issues.length > 0) {
                console.log(`${name}/${section} ${style}/${size} [${variant}] diff=${diff} ${JSON.stringify(issues)}`)
              }
            }
          }
        }
      }
      plugin.fetchData = fetchData
    }
  } finally {
    await browser.close()
  }

  console.log(`${rows.length} cards measured`)
  const json = option("json")
  if (json) writeFileSync(json, JSON.stringify(rows, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
