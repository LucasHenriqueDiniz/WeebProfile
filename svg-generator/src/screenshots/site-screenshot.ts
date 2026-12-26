/**
 * Screenshots of the pages of the websites plugin, for sites whose thumbnail is set to
 * "screenshot" (weeb-plugins/src/plugins/websites/services/screenshot.ts calls this
 * through globalThis).
 *
 * Taken with a Browser Run Quick Action (the BROWSER binding) and kept in R2 under
 * screenshots/, one per URL. A copy younger than SCREENSHOT_FRESH_MS is used as is; an
 * older one is retaken, and still used if retaking fails. Browser time is billed (10 h a
 * month come with Workers Paid; one page took 3 to 18 s, measured 18/11/2026), and the
 * cron regenerates every card daily, so without the cache each site would cost a
 * screenshot a day.
 *
 * A page can be photographed before it draws itself, as a blank rectangle or a loading
 * screen. Such a picture has almost nothing in it, so it is small as a JPEG: the page is
 * then taken once more with a longer wait. If it is still blank (a site that blocks the
 * browser), that is remembered for a week, and the site shows its own image or its preview.
 *
 * Cookie banners and ads cover the page in a screenshot. Ad requests are blocked, and a
 * stylesheet hides consent banners. It is CSS and not a script because a page's CSP
 * blocks an injected script (heartopia.guide does) far more often than an inline style.
 */

import type { BrowserRun, R2Bucket } from "@cloudflare/workers-types"
import { log } from "../utils/log.js"

export const SCREENSHOT_FRESH_MS = 7 * 24 * 60 * 60 * 1000
/** Past this, the generation stops waiting and the site uses its preview image. */
export const SCREENSHOT_WAIT_MS = 25_000
/**
 * The same limit for a page taken twice, both tries together. The dashboard gives up on a
 * generation after 60 s, and a screenshot can start 20 s into it (websites/fetchData.ts).
 */
export const SCREENSHOT_RETAKE_WAIT_MS = 30_000
/**
 * Sizes of a 1200x630 JPEG, measured 25/12/2026: a black page 5 KB, one that says only
 * "Your request was blocked." 7 KB, a search box alone on white 10 KB, a boot screen with a
 * logo 12.6 KB, a page of eight lines of text 17 KB, the sites of a card 59 KB or more.
 *
 * Under the first size the page may not have drawn itself yet, so it is worth a second look.
 * After that look only a picture under the other size is blank; one between them is a page
 * that simply has little in it.
 */
export const SCREENSHOT_SPARSE_BYTES = 16_000
export const SCREENSHOT_BLANK_BYTES = 8_000
/** When the second look fails, how long until the page is tried again. */
const RETRY_AFTER_MS = 24 * 60 * 60 * 1000
/** Same cap as the plugin's other thumbnails. */
export const SCREENSHOT_MAX_BYTES = 300_000
const VIEWPORT = { width: 1200, height: 630 }

/** Consent banners: by label, id or class, plus the usual consent managers. */
const HIDE_OVERLAYS = `
body [aria-label*="cookie" i], body [aria-label*="consent" i], body [id*="cookie" i], body [id*="consent" i],
body [class*="cookie-banner" i], body [class*="cookie-consent" i], body [class*="cookie-notice" i],
body [class*="cookiebanner" i], #onetrust-consent-sdk, #CybotCookiebotDialog, #didomi-host,
.qc-cmp2-container, #usercentrics-root, .fc-consent-root, .cky-consent-container, .osano-cm-window,
ins.adsbygoogle, iframe[src*="googlesyndication"], iframe[id^="google_ads"]
{ display: none !important; }`

/** Ad networks (regular expressions, as Browser Run takes them). */
const BLOCKED_REQUESTS = [
  "googlesyndication\\.com",
  "doubleclick\\.net",
  "adservice\\.google\\.",
  "googletagservices\\.com",
  "fundingchoicesmessages\\.google\\.com",
]

export interface ScreenshotEnv {
  BROWSER?: Pick<BrowserRun, "quickAction">
  SCREENSHOTS?: Pick<R2Bucket, "get" | "put">
}

async function cacheKey(url: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url))
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
  return `screenshots/${hex}.jpg`
}

function toDataUri(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return `data:image/jpeg;base64,${btoa(binary)}`
}

const isJpeg = (bytes: Uint8Array) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff

const isSparse = (bytes: Uint8Array) => bytes.length < SCREENSHOT_SPARSE_BYTES
const isBlank = (bytes: Uint8Array) => bytes.length < SCREENSHOT_BLANK_BYTES

/** The usual wait: until the network goes quiet, and a moment for the entrance to finish. */
const QUICK = { gotoOptions: { waitUntil: "networkidle2", timeout: 15_000 }, waitForTimeout: 2_500 } as const
/** For a page that came out sparse: Windows XP Online boots for about 8 s with no request open. */
const PATIENT = { gotoOptions: { waitUntil: "load", timeout: 15_000 }, waitForTimeout: 12_000 } as const

async function capture(
  browser: Pick<BrowserRun, "quickAction">,
  url: string,
  wait: typeof QUICK | typeof PATIENT
): Promise<Uint8Array | null> {
  const host = new URL(url).hostname
  const response = await browser.quickAction("screenshot", {
    url,
    viewport: VIEWPORT,
    screenshotOptions: { type: "jpeg", quality: 72 },
    ...wait,
    // A page that never goes quiet (DropCut) is taken as it is when the wait runs out.
    bestAttempt: true,
    rejectRequestPattern: BLOCKED_REQUESTS,
    addStyleTag: [{ content: HIDE_OVERLAYS }],
  })
  const browserMs = Math.round(Number(response.headers.get("X-Browser-Ms-Used")) || 0)
  if (!response.ok || !(response.headers.get("Content-Type") ?? "").startsWith("image/jpeg")) {
    log.warn("screenshot.failed", { host, status: response.status, browserMs })
    return null
  }
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (!isJpeg(bytes) || bytes.length > SCREENSHOT_MAX_BYTES) {
    log.warn("screenshot.rejected", { host, bytes: bytes.length, browserMs })
    return null
  }
  log.info("screenshot.taken", { host, bytes: bytes.length, browserMs })
  return bytes
}

/** One try, or null when it fails or the time runs out. */
async function attempt(
  browser: Pick<BrowserRun, "quickAction">,
  url: string,
  wait: typeof QUICK | typeof PATIENT,
  ms: number
): Promise<Uint8Array | null> {
  try {
    return await Promise.race([capture(browser, url, wait), timeout(ms)])
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    log.warn("screenshot.failed", { host: new URL(url).hostname, reason })
    return null
  }
}

const timeout = (ms: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))

/**
 * The function the websites plugin calls: a data URI of the page, or null. Never throws.
 * `now` is injectable for tests.
 */
export function makeSiteScreenshot(env: ScreenshotEnv, now: () => number = Date.now) {
  return async (url: string): Promise<string | null> => {
    const { BROWSER, SCREENSHOTS } = env
    if (!BROWSER || !SCREENSHOTS) return null
    const host = new URL(url).hostname

    const key = await cacheKey(url)
    let cached: Uint8Array | null = null
    let takenAt = 0
    let secondLook: string | undefined
    try {
      const object = await SCREENSHOTS.get(key)
      if (object) {
        cached = new Uint8Array(await object.arrayBuffer())
        takenAt = Number(object.customMetadata?.takenAt) || 0
        secondLook = object.customMetadata?.secondLook
      }
    } catch (error) {
      log.warn("screenshot.cache_unreadable", { host, reason: error instanceof Error ? error.message : String(error) })
    }
    // Only a picture that got its second look is trusted when there is little in it.
    const good = cached && (!isSparse(cached) || (secondLook === "done" && !isBlank(cached))) ? cached : null
    if (cached && (good || secondLook) && now() - takenAt < SCREENSHOT_FRESH_MS) return good ? toDataUri(good) : null

    const startedAt = now()
    const first = await attempt(BROWSER, url, QUICK, SCREENSHOT_WAIT_MS)
    if (!first) return good ? toDataUri(good) : null

    let picture = first
    let look: "done" | "failed" | undefined
    let age = 0
    if (isSparse(first)) {
      log.info("screenshot.sparse", { host, bytes: first.length })
      const second = await attempt(BROWSER, url, PATIENT, SCREENSHOT_RETAKE_WAIT_MS - (now() - startedAt))
      // Without an answer the first picture says nothing, and trying at every generation would
      // open the browser twice each time: it counts as blank until tomorrow.
      look = second ? "done" : "failed"
      if (second) picture = second
      else age = SCREENSHOT_FRESH_MS - RETRY_AFTER_MS
      // A page that did not draw never replaces a picture of it drawn.
      if (good && (!second || isBlank(second))) {
        picture = good
        look = "done"
      }
    }

    try {
      await SCREENSHOTS.put(key, picture, {
        httpMetadata: { contentType: "image/jpeg" },
        customMetadata: { takenAt: String(now() - age), url, ...(look ? { secondLook: look } : {}) },
      })
    } catch (error) {
      log.warn("screenshot.cache_unwritable", { host, reason: error instanceof Error ? error.message : String(error) })
    }
    return look !== "failed" && !isBlank(picture) ? toDataUri(picture) : null
  }
}
