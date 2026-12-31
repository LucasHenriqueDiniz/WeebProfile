/**
 * The cards the home's hero draws piece by piece (lib/landing/live-cards.json) and the ones that
 * join them on the wall of the sign-in page (lib/landing/wall-cards.json), from the plugins' own
 * examples in public/previews. An <img> cannot be animated inside, and each
 * example carries the font (44 KB) and the CSS of every plugin: here the markup comes out
 * alone, with the rules it uses and its pictures at the size they are shown.
 *
 *   node scripts/build-live-cards.mjs        (after `pnpm generate-previews`)
 */
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"
import postcss from "postcss"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
// Wrangler brings it (through miniflare): enough for a script run by hand.
const require = createRequire(import.meta.url)
const sharp = createRequire(createRequire(require.resolve("wrangler")).resolve("miniflare"))("sharp")

const HERO = {
  github: "isocalendar",
  listenbrainz: "top_albums",
  steam: "statistics",
  duolingo: "current_streak",
  myanimelist: "character_favorites",
  chess: "results",
  codeforces: "problems_solved",
  codewars: "rank_honor",
  devto: "top_tags",
}
const WALL = {
  "16personalities": "personality",
  github_repo: "banner_centered_gradient",
  lastfm: "top_artists",
  leetcode: "solved",
  lyfta: "statistics",
  stackoverflow: "tags_expertise",
  wakatime: "languages",
  wow_forever: "character",
  league_of_legends: "mastery",
}
/** Widest side of each picture: twice what it takes on screen. */
const PICTURE = 300
const SMALL_PICTURE = 160

const FONT = /@font-face\s*{[^}]*}/g

async function picture(source, size) {
  const [, data] = source.split("base64,")
  const file = await sharp(Buffer.from(data, "base64"))
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 70 })
    .toBuffer()
  return `data:image/webp;base64,${file.toString("base64")}`
}

/** Only the rules whose classes and ids are in the card. The dark ones follow the site's theme. */
function usedCss(css, document) {
  const has = (selector) => {
    const clean = selector.replace(/::?(before|after|hover|focus|focus-visible|first-child|last-child)\b/g, "").trim()
    if (/:root|:host/.test(clean)) return false
    try {
      return !!document.querySelector(clean.replace(/^:where\((.*)\)$/, "$1"))
    } catch {
      return false
    }
  }
  const tree = postcss.parse(css)
  tree.walkComments((comment) => comment.remove())
  tree.walkAtRules("media", (media) => {
    if (!/prefers-color-scheme:\s*dark/.test(media.params)) return
    media.walkRules(
      (rule) => (rule.selectors = rule.selectors.filter(has).map((selector) => `:host([data-dark]) ${selector}`))
    )
    media.replaceWith(media.nodes)
  })
  tree.walkRules((rule) => {
    if (rule.parent.type === "atrule" && /keyframes/.test(rule.parent.name)) return
    if (rule.selector.includes(":host(")) return
    const kept = rule.selectors.filter((selector) => selector === "*" || (!/:hover/.test(selector) && has(selector)))
    if (kept.length === 0) rule.remove()
    else rule.selectors = kept
  })
  const text = tree.toString()
  tree.walkAtRules((rule) => {
    if (
      /keyframes/.test(rule.name) &&
      !new RegExp(`animation[^;]*\\b${rule.params}\\b`).test(text + document.body.innerHTML)
    )
      rule.remove()
    else if (rule.nodes?.length === 0) rule.remove()
  })
  return tree
    .toString()
    .replace(/\s+/g, " ")
    .replace(/ ?([{};,]) ?/g, "$1")
    .replace(/: /g, ":")
    .trim()
}

async function build(sections, file) {
  const cards = {}
  for (const [plugin, section] of Object.entries(sections)) {
    const svg = readFileSync(path.join(root, `public/previews/${plugin}/default/${section}.svg`), "utf8")
    if (plugin === "github") {
      for (const [face] of svg.matchAll(FONT)) {
        const weight = face.match(/font-weight:\s*(\d+)/)[1]
        writeFileSync(
          path.join(root, `public/fonts/poppins-${weight}.woff2`),
          Buffer.from(face.match(/base64,([^)"']+)/)[1], "base64")
        )
      }
    }
    const [, width, height] = svg.match(/width="(\d+)" height="(\d+)"/)
    const inner = svg.replace(/^<svg[^>]*><foreignObject[^>]*>/, "").replace(/<\/foreignObject><\/svg>\s*$/, "")
    const { document } = new JSDOM(`<body><div id="svg-main" class="half default">${inner}</div></body>`).window
    const css = [...document.querySelectorAll("style")].map((style) => style.textContent.replace(FONT, "")).join("\n")
    document.querySelectorAll("style, title").forEach((element) => element.remove())

    for (const image of document.querySelectorAll("img")) {
      image.removeAttribute("data-name")
      image.alt = ""
      if (
        /avatar/.test(image.outerHTML) ||
        (plugin === "steam" && image.clientWidth === 0 && image.style.width === "40px")
      ) {
        const sora = await sharp(path.join(root, "public/sora/sora-head.webp"))
          .resize(96, 96, { fit: "contain", background: "#67e8f9" })
          .flatten({ background: "#67e8f9" })
          .webp({ quality: 80 })
          .toBuffer()
        image.src = `data:image/webp;base64,${sora.toString("base64")}`
        continue
      }
      if (image.src.startsWith("data:"))
        image.src = await picture(image.src, Number(image.width) >= 200 || plugin === "steam" ? PICTURE : SMALL_PICTURE)
    }
    for (const element of document.querySelectorAll("[style*='base64']")) {
      // A section may hold several, as CSS variables.
      let style = element.getAttribute("style")
      for (const [source] of style.matchAll(/data:[^"')]+/g)) {
        style = style.replace(source, await picture(source, SMALL_PICTURE))
      }
      element.setAttribute("style", style)
    }
    // A year of days is 371 pieces to move one by one: by week it is 53.
    if (plugin === "github") {
      const days = [...document.querySelectorAll("g > g")]
      for (let i = 0; i < days.length; i += 7) {
        const week = document.createElementNS("http://www.w3.org/2000/svg", "g")
        week.setAttribute("data-week", "")
        days[i].before(week)
        week.append(...days.slice(i, i + 7))
      }
    }
    const main = document.querySelector("#svg-main")
    cards[plugin] = {
      width: Number(width),
      height: Number(height),
      css: usedCss(css, document),
      html: main.outerHTML.replace(/<!--.*?-->/g, "").replace(/\s+/g, " "),
    }
    console.log(
      plugin,
      section,
      `${width}x${height}`,
      "css",
      cards[plugin].css.length,
      "html",
      cards[plugin].html.length
    )
  }
  writeFileSync(path.join(root, "lib/landing", file), `${JSON.stringify(cards)}\n`)
}

await build(HERO, "live-cards.json")
await build(WALL, "wall-cards.json")
