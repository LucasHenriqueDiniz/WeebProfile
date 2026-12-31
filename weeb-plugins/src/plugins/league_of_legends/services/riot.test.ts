import { afterEach, describe, expect, it, vi } from "vitest"
import { createRiotClient } from "./riot"

const limited = (seconds: number) => new Response(null, { status: 429, headers: { "Retry-After": String(seconds) } })

/** Riot answers 429 with `seconds` once, then 200. */
function stubOnce(seconds: number) {
  const fetch = vi.fn(async () => Response.json({}))
  fetch.mockResolvedValueOnce(limited(seconds))
  vi.stubGlobal("fetch", fetch)
  return fetch
}

const RATE_LIMITED = "League of Legends: Riot API is rate limited (HTTP 429) on the rank."

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// Each test has a key of its own, since the pauses outlive a card.
describe("a 429", () => {
  it("leaves the host alone for every card until a long Retry-After passes", async () => {
    const fetch = stubOnce(90)
    const get = (key: string, host: string) => createRiotClient(key).get(host, "/x", "rank")
    await expect(get("key-long", "br1")).rejects.toThrow(RATE_LIMITED)

    await expect(get("key-long", "br1")).rejects.toThrow(RATE_LIMITED)
    expect(fetch).toHaveBeenCalledTimes(1)

    await expect(get("key-long", "euw1")).resolves.toEqual({})
    await expect(get("key-other", "br1")).resolves.toEqual({})
    expect(fetch).toHaveBeenCalledTimes(3)

    const later = Date.now() + 91_000
    vi.spyOn(Date, "now").mockReturnValue(later)
    await expect(get("key-long", "br1")).resolves.toEqual({})
  })

  it("makes a card arriving during a short pause wait it out", async () => {
    vi.useFakeTimers()
    const fetch = stubOnce(5)
    const first = createRiotClient("key-short").get("br1", "/x", "rank")
    await vi.advanceTimersByTimeAsync(0)
    const second = createRiotClient("key-short").get("br1", "/y", "rank")
    await vi.advanceTimersByTimeAsync(4_000)
    expect(fetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1_000)
    await expect(Promise.all([first, second])).resolves.toEqual([{}, {}])
    expect(fetch).toHaveBeenCalledTimes(3)
  })
})
