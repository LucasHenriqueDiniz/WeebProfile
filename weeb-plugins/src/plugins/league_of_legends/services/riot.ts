/**
 * Riot API client for one card: the key goes in the X-Riot-Token header only (never in a
 * URL, a log or an error message), and errors name the part that failed, not the URL,
 * which carries the PUUID.
 *
 * Limits: 10 s per request and 45 s for the whole card. A 5xx or a network failure is
 * tried once more.
 *
 * A 429 is the key's limit, not the card's: its Retry-After pauses that host for every
 * card on the isolate. A card waits a pause out while its own waits add up to 20 s at
 * most; past that it fails at once, without asking Riot.
 */

const REQUEST_TIMEOUT_MS = 10_000
const TOTAL_TIMEOUT_MS = 45_000
const WAIT_BUDGET_MS = 20_000
const RETRY_DELAY_MS = 500

/** Until when Riot asked each key and host to be left alone. */
const pauses = new Map<string, number>()

/** Test hook: the pauses outlive a test otherwise. */
export const clearRiotPauses = (): void => pauses.clear()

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
  // What the card has waited, and until when: requests waiting together count once.
  let coveredUntil = 0
  let waited = 0

  /** Counts the wait until `until` against the card's: false when it does not fit. */
  const afford = (until: number): boolean => {
    const added = until - Math.max(Date.now(), coveredUntil)
    if (added > 0) {
      if (waited + added > WAIT_BUDGET_MS || until >= deadline) return false
      waited += added
      coveredUntil = until
    }
    return true
  }

  async function get<T>(host: string, path: string, what: string): Promise<T> {
    const limit = `${apiKey} ${host}`
    let retried = false
    let limited = false
    for (;;) {
      for (let until = pauses.get(limit) ?? 0; until > Date.now(); until = pauses.get(limit) ?? 0) {
        if (!afford(until)) throw failure(what, "is rate limited (HTTP 429)")
        await sleep(until - Date.now())
      }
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
        if (!Number.isFinite(wait)) throw failure(what, "is rate limited (HTTP 429)")
        pauses.set(limit, Math.max(pauses.get(limit) ?? 0, Date.now() + wait * 1000))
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
