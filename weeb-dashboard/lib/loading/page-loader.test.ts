import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  DELAY_MS,
  ENTER_MS,
  LEAVE_MS,
  MIN_MS,
  outOfSight,
  SETTLE_MS,
  SLOW_MS,
  startWaiting,
  usePageLoader,
} from "./page-loader"

const phase = () => usePageLoader.getState().phase

/** Every phase it goes through while `run` plays. */
function phasesDuring(run: () => void): string[] {
  const seen: string[] = []
  const stop = usePageLoader.subscribe((state, before) => state.phase !== before.phase && seen.push(state.phase))
  run()
  stop()
  return seen
}

describe("the screen between pages", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.runAllTimers()
    vi.useRealTimers()
  })

  it("is never shown for a page that opens fast", () => {
    const seen = phasesDuring(() => {
      const done = startWaiting()
      vi.advanceTimersByTime(DELAY_MS - 20)
      done()
      vi.advanceTimersByTime(5000)
    })
    expect(seen).toEqual(["armed", "idle"])
  })

  it("stays long enough not to blink when the page arrives right after it came in", () => {
    const done = startWaiting()
    vi.advanceTimersByTime(DELAY_MS + 10)
    expect(phase()).toBe("shown")
    done()
    vi.advanceTimersByTime(MIN_MS - 60)
    expect(phase()).toBe("shown")
    vi.advanceTimersByTime(100)
    expect(phase()).toBe("leaving")
    vi.advanceTimersByTime(LEAVE_MS)
    expect(phase()).toBe("idle")
  })

  it("lets the page change only when it is covered, or when there is nothing over it", () => {
    const change = vi.fn()
    const done = startWaiting()
    outOfSight(change)
    expect(change).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(DELAY_MS + 20)
    outOfSight(change)
    vi.advanceTimersByTime(ENTER_MS - 40)
    expect(change).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(40)
    expect(change).toHaveBeenCalledTimes(2)
    outOfSight(change)
    expect(change).toHaveBeenCalledTimes(3)
    done()
  })

  it("is one screen for waits that follow each other: the code, then the data", () => {
    const seen = phasesDuring(() => {
      const code = startWaiting()
      vi.advanceTimersByTime(900)
      code()
      vi.advanceTimersByTime(SETTLE_MS - 10)
      const data = startWaiting({ bare: true })
      vi.advanceTimersByTime(900)
      data()
      vi.advanceTimersByTime(1000)
    })
    expect(seen).toEqual(["armed", "shown", "leaving", "idle"])
  })

  it("comes back in when something is awaited again on its way out", () => {
    const first = startWaiting()
    vi.advanceTimersByTime(1000)
    first()
    vi.advanceTimersByTime(SETTLE_MS + 10)
    expect(phase()).toBe("leaving")
    const second = startWaiting()
    expect(phase()).toBe("shown")
    second()
    vi.advanceTimersByTime(1000)
    expect(phase()).toBe("idle")
  })

  it("comes in sooner when the page before is gone", () => {
    const done = startWaiting({ bare: true })
    vi.advanceTimersByTime(DELAY_MS / 2)
    expect(phase()).toBe("shown")
    done()
  })

  it("says that it is taking long, and forgets it for the next page", () => {
    const done = startWaiting()
    vi.advanceTimersByTime(DELAY_MS + SLOW_MS)
    expect(usePageLoader.getState().slow).toBe(true)
    done()
    vi.advanceTimersByTime(1000)
    expect(usePageLoader.getState()).toEqual({ phase: "idle", slow: false, drawing: false, bare: false })
    const next = startWaiting()
    vi.advanceTimersByTime(DELAY_MS + 10)
    expect(usePageLoader.getState()).toMatchObject({ phase: "shown", slow: false })
    next()
  })
})
