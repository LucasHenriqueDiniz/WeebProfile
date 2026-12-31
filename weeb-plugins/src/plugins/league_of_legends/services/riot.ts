/**
 * Riot API client for one card: the key goes in the X-Riot-Token header only (never in a
 * URL, a log or an error message), and errors name the part that failed, not the URL,
 * which carries the PUUID.
 *
 * Limits: 10 s per request and 45 s for the whole card. A 429 waits for its Retry-After
 * while the card's waits add up to 20 s at most; a 5xx or a network failure is tried once
 * more.
 */

const REQUEST_TIMEOUT_MS = 10_000
const TOTAL_TIMEOUT_MS = 45_000
const WAIT_BUDGET_MS = 20_000
const RETRY_DELAY_MS = 500

export class RiotNotFoundError extends Error {
  constructor(what: string) {
    super(`League of Legends: Riot API has no ${what} (HTTP 404).`)
    this.name = "RiotNotFoundError"
  }
}

export interface RiotClient {
  /**
   * @param host - a platform ("br1") or a regional cluster ("americas")
   * @param path - path and query, its variable parts already encoded
   * @param what - what is being read, for the error message
   */
  get<T>(host: string, path: string, what: string): Promise<T>
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const failure = (what: string, reason: string): Error =>
  new Error(`League of Legends: Riot API ${reason} on the ${what}.`)

export function createRiotClient(apiKey: string): RiotClient {
  const deadline = Date.now() + TOTAL_TIMEOUT_MS
  // One pause for every request of the card: requests that hit the limit together wait together.
  let pausedUntil = 0
  let waited = 0

  const pause = (ms: number): boolean => {
    const now = Date.now()
    const until = now + ms
    const added = until - Math.max(now, pausedUntil)
    if (added > 0) {
      if (waited + added > WAIT_BUDGET_MS || until >= deadline) return false
      waited += added
      pausedUntil = until
    }
    return true
  }

  async function get<T>(host: string, path: string, what: string): Promise<T> {
    let retried = false
    let limited = false
    for (;;) {
      while (pausedUntil > Date.now()) await sleep(pausedUntil - Date.now())
      const left = deadline - Date.now()
      if (left <= 0) throw failure(what, "took too long (45 s for the card)")

      let response: Response | null = null
      try {
        response = await fetch(`https://${host}.api.riotgames.com${path}`, {
          headers: { "X-Riot-Token": apiKey },
          signal: AbortSignal.timeout(Math.min(REQUEST_TIMEOUT_MS, left)),
        })
      } catch (error) {
        if (retried) {
          const name = error instanceof Error ? error.name : ""
          throw failure(what, name === "TimeoutError" || name === "AbortError" ? "timed out" : "could not be reached")
        }
      }

      if (response?.ok) {
        try {
          return (await response.json()) as T
        } catch {
          if (retried) throw failure(what, "sent an unreadable answer")
          response = null
        }
      }

      const status = response?.status
      if (status === 401 || status === 403) {
        throw new Error(`League of Legends: the server's Riot key was refused (HTTP ${status}).`)
      }
      if (status === 404) throw new RiotNotFoundError(what)
      if (status === 429) {
        const header = response!.headers.get("Retry-After")
        // A limit of the service itself comes without the header: one more try, no more.
        const seconds = Number(header)
        const wait = header && Number.isFinite(seconds) ? Math.max(1, seconds) : limited ? Number.NaN : 1
        limited = true
        if (!Number.isFinite(wait) || !pause(wait * 1000)) {
          throw failure(what, "is rate limited (HTTP 429)")
        }
        continue
      }
      if (status !== undefined && status < 500) throw failure(what, `refused the request (HTTP ${status})`)
      if (retried) throw failure(what, `failed (HTTP ${status ?? "no answer"})`)
      retried = true
      await sleep(RETRY_DELAY_MS)
    }
  }

  return { get }
}

/** `items` through `task`, at most `limit` at a time, results in the items' order. */
export async function inBatches<T, R>(items: readonly T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  let failed = false
  const worker = async () => {
    while (!failed && next < items.length) {
      const index = next++
      try {
        results[index] = await task(items[index]!)
      } catch (error) {
        // The card is lost: the other workers stop asking.
        failed = true
        throw error
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}
