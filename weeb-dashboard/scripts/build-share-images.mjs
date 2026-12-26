/**
 * The pictures of the links to the site (public/share): the site's own and one for each public
 * template, from the same pieces the site is made of (scripts/share-image). Run it after a change
 * to the look of the site or of an example card, or when a public template is added or changed.
 *
 *   node scripts/build-share-images.mjs [site|<template id>]        (needs Chrome)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createServer } from "vite"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const SITE = "https://weebprofile.lucashdo.com"
const WIDTH = 1200
const HEIGHT = 630

// Neither is a dependency of the dashboard: enough for a script run by hand.
const require = createRequire(import.meta.url)
const sharp = createRequire(createRequire(require.resolve("wrangler")).resolve("miniflare"))("sharp")
const { chromium } = createRequire(path.join(root, "../svg-generator/package.json"))("playwright-core")

const only = process.argv[2]
const { templateDescriptions } = JSON.parse(readFileSync(path.join(root, "public/locales/en/translation.json"), "utf8"))
const { templates } = await (await fetch(`${SITE}/api/templates?public=true`)).json()
const pictures = [
  { name: "site", query: "" },
  ...templates.map((template) => ({
    name: `template-${template.id}`,
    query: `?${new URLSearchParams({
      template: JSON.stringify({ ...template, description: templateDescriptions[template.id] ?? template.description }),
    })}`,
  })),
].filter(({ name }) => !only || name.endsWith(only))

const server = await createServer({ root, logLevel: "warn", server: { port: 0 } })
const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }))
try {
  await server.listen()
  mkdirSync(path.join(root, "public/share"), { recursive: true })
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2 })
  // Vite prepares the whole app for the first one.
  context.setDefaultTimeout(120_000)
  // The fonts of the cards are a Function, which Vite does not have.
  await context.route("**/api/fonts/**", async (route) => {
    const { pathname, search } = new URL(route.request().url())
    const response = await fetch(SITE + pathname + search)
    await route.fulfill({ body: Buffer.from(await response.arrayBuffer()), contentType: "font/woff2" })
  })
  await Promise.all(
    pictures.map(async ({ name, query }) => {
      const page = await context.newPage()
      await page.goto(`${server.resolvedUrls.local[0]}scripts/share-image/index.html${query}`)
      await page.locator("[data-live-card], iframe").last().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(3000)
      const file = await sharp(await page.screenshot())
        .resize(WIDTH, HEIGHT)
        .jpeg({ quality: 88, chromaSubsampling: "4:4:4", mozjpeg: true })
        .toBuffer()
      writeFileSync(path.join(root, `public/share/${name}.jpg`), file)
      console.log(name, `${Math.round(file.length / 1024)} KB`)
    })
  )
} finally {
  await browser.close()
  await server.close()
}
