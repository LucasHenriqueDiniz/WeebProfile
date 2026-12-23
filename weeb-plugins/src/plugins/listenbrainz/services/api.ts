/**
 * The ListenBrainz API, one call at a time.
 *
 * Its rules (https://listenbrainz.readthedocs.io/en/latest/users/api/index.html): at most one
 * call per second for the whole application, a User-Agent with a contact, and the
 * X-RateLimit-* headers say when to stop.
 */

import { ApiError } from "../../shared/utils/errors"
import { USER_AGENT } from "../../../utils/user-agent"

const API_BASE = "https://api.listenbrainz.org/1"
const CALL_INTERVAL_MS = 1_000
const CALL_TIMEOUT_MS = 8_000
/** For a 429 without X-RateLimit-Reset-In. The window measured on 22/12/2026 is 10 s. */
const DEFAULT_RESET_S = 10
/** How long to wait each time a web page comes instead of data; after the last one, give up. */
const WEB_PAGE_WAITS_MS = [3_000, 6_000]

export class ListenBrainzUserNotFound extends Error {}

/**
 * When the next call may leave. Every card drawn by this isolate shares it, because the limit
 * belongs to the application. It is a time and not a queue of promises: a Worker cannot wait
 * for a promise that another request created.
 */
let nextCallAt = 0
/** Until when nobody may call, whoever was told so. */
let heldUntil = 0

function holdCallsFor(ms: number): void {
  heldUntil = Math.max(heldUntil, Date.now() + ms)
}

/** Reserves the next free second and waits for it. Throws `reason` when it comes too late. */
async function takeTurn(deadline: number, reason: Error): Promise<void> {
  // Again when another card was told to stop while this one waited.
  do {
    const turn = Math.max(Date.now(), nextCallAt, heldUntil)
    if (turn >= deadline) throw reason
    nextCallAt = turn + CALL_INTERVAL_MS
    const wait = turn - Date.now()
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  } while (Date.now() < heldUntil)
}

function resetInMs(headers: Headers): number {
  const seconds = Number(headers.get("X-RateLimit-Reset-In") ?? Number.NaN)
  return (Number.isFinite(seconds) ? Math.max(1, seconds) : DEFAULT_RESET_S) * 1_000
}

interface Answer {
  status: number
  ok: boolean
  headers: Headers
  body: string
}

async function request(path: string, deadline: number): Promise<Answer> {
  // The timer covers the body too.
  const controller = new AbortController()
  const timeout = Math.max(1, Math.min(CALL_TIMEOUT_MS, deadline - Date.now()))
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(`${API_BASE}/${path}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: controller.signal,
    })
    return {
      status: response.status,
      ok: response.ok,
      headers: response.headers,
      body: response.status === 204 ? "" : await response.text(),
    }
  } catch (error) {
    if (controller.signal.aborted) throw new Error(`no answer in ${Math.round(timeout / 1_000)} s`)
    throw error instanceof Error ? error : new Error(String(error))
  } finally {
    clearTimeout(timer)
  }
}

function parseObject(body: string): object | null {
  try {
    const parsed: unknown = JSON.parse(body)
    return parsed && typeof parsed === "object" ? parsed : null
  } catch {
    return null
  }
}

/**
 * The JSON at `path`, or null for a 204: the statistic was not calculated yet, or the user
 * played nothing in that period.
 *
 * Asks again once after a 429, once after a 5xx or a network failure, and twice after a 200
 * with a web page: from inside Cloudflare, 4 of 27 calls got "Verifying your browser"
 * (22/12/2026) and seconds later the API answered as usual. The page is only waited out.
 * `deadline` ends all of it, waits included.
 */
export async function getListenBrainz<T>(path: string, deadline: number): Promise<T | null> {
  let reason = new Error("no time left to ask")
  let limited = false
  let failed = false
  let webPages = 0

  for (;;) {
    await takeTurn(deadline, reason)

    let answer: Answer
    try {
      answer = await request(path, deadline)
    } catch (error) {
      reason = error as Error
      if (failed) throw reason
      failed = true
      continue
    }

    if (answer.headers.get("X-RateLimit-Remaining") === "0") holdCallsFor(resetInMs(answer.headers))

    if (answer.status === 204) return null
    if (answer.status === 404) throw new ListenBrainzUserNotFound()
    if (answer.status === 429) {
      reason = new ApiError("Too many requests", 429, "ListenBrainz")
      if (limited) throw reason
      limited = true
      holdCallsFor(resetInMs(answer.headers))
      continue
    }
    if (!answer.ok) {
      reason = new ApiError(`HTTP ${answer.status}`, answer.status, "ListenBrainz")
      if (failed || answer.status < 500) throw reason
      failed = true
      continue
    }

    const data = parseObject(answer.body)
    if (data) return data as T

    reason = new Error("it answered with a web page instead of data")
    const wait = WEB_PAGE_WAITS_MS[webPages]
    if (wait === undefined) throw reason
    webPages++
    holdCallsFor(wait)
  }
}
