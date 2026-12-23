/**
 * Tells IndexNow which pages of the site are new or changed, so that Bing reads them again soon. Bing
 * and the engines that share its list take part; Google does not.
 *
 *   node scripts/indexnow.mjs <state.json>            # prints the pages
 *   node scripts/indexnow.mjs <state.json> --submit   # sends them, then writes the state
 *
 * The pages come from the live sitemap, so one is announced only once deployed. The state has every page
 * announced so far with the `lastmod` it had; a page whose sitemap entry has no date is announced once.
 * With no state every page goes. .github/workflows/indexnow.yml runs this once a day and keeps the state;
 * a run that fails writes none, and the next one sends what it missed.
 *
 * The key is not a secret: the site serves it at /<key>.txt, which is how an engine checks that who
 * announces the page is who publishes it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"

const ORIGIN = "https://weebprofile-dashboard.pages.dev"
const SITEMAP = `${ORIGIN}/sitemap.xml`
const KEY = "9646aa3c283ec0bf61cc0e6769989bfc"
const KEY_URL = `${ORIGIN}/${KEY}.txt`
const ENDPOINT = "https://api.indexnow.org/indexnow"
const TIMEOUT_MS = 30_000

async function read(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`GET ${url}: ${response.status}`)
  return response.text()
}

/** Each page of a sitemap with the day it last changed, or "" where the sitemap does not say. */
async function pagesOf(url) {
  const xml = await read(url)
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => [
    /<loc>\s*([^<\s]+)/.exec(entry)?.[1],
    /<lastmod>\s*(\d{4}-\d{2}-\d{2})/.exec(entry)?.[1] ?? "",
  ])
  if (entries.length === 0) throw new Error(`${url} lists no page.`)
  return Object.fromEntries(entries)
}

const [statePath, flag] = process.argv.slice(2)
if (!statePath || (flag !== undefined && flag !== "--submit"))
  throw new Error("usage: indexnow.mjs <state.json> [--submit]")

const live = await pagesOf(SITEMAP)
const announced = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : {}
const urlList = Object.keys(live).filter((url) => announced[url] !== live[url])
console.log([`${Object.keys(live).length} pages in the sitemap, ${urlList.length} to announce`, ...urlList].join("\n"))

if (flag === "--submit") {
  if (urlList.length > 0) {
    if ((await read(KEY_URL)).trim() !== KEY) throw new Error(`${KEY_URL} does not serve the key.`)
    const sent = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(ORIGIN).host, key: KEY, keyLocation: KEY_URL, urlList }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!sent.ok) throw new Error(`IndexNow answered ${sent.status}: ${await sent.text()}`)
    console.log(`Sent: HTTP ${sent.status}${sent.status === 202 ? ", key check pending" : ""}`)
  }
  // A page missing today stays, so that one bad answer of the site does not announce it all over again.
  writeFileSync(statePath, JSON.stringify({ ...announced, ...live }))
}
