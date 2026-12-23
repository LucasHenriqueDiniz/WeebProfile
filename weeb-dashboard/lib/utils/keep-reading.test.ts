// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { keepReading } from "./keep-reading"

const SECOND = 1000
const MINUTE = 60 * SECOND

describe("keepReading", () => {
  const read = vi.fn()
  let stop: () => void

  beforeEach(() => {
    vi.useFakeTimers()
    read.mockReset()
    stop = keepReading(read, { from: Date.now() + 2 * SECOND, retry: 4 * SECOND })
  })
  afterEach(() => {
    stop()
    vi.useRealTimers()
  })

  const readsIn = (ms: number) => {
    read.mockClear()
    vi.advanceTimersByTime(ms)
    return read.mock.calls.length
  }
  const comeBackOnline = () => window.dispatchEvent(new Event("online"))

  it("waits twice as long after each read, up to 5 minutes", () => {
    expect(readsIn(2 * SECOND - 1)).toBe(0)
    expect(readsIn(1)).toBe(1)
    expect(readsIn(4 * SECOND)).toBe(1)
    expect(readsIn(8 * SECOND)).toBe(1)
    vi.advanceTimersByTime(20 * MINUTE)
    expect(readsIn(20 * MINUTE)).toBe(4)
  })

  it("reads right away back online, and starts over the waits", () => {
    vi.advanceTimersByTime(20 * MINUTE)
    read.mockClear()
    comeBackOnline()
    expect(read).toHaveBeenCalledTimes(1)
    expect(readsIn(4 * SECOND)).toBe(1)
  })

  it("does not read before the first time asked for, even back online", () => {
    comeBackOnline()
    expect(read).not.toHaveBeenCalled()
    expect(readsIn(2 * SECOND)).toBe(1)
  })

  it("stops", () => {
    stop()
    comeBackOnline()
    expect(readsIn(20 * MINUTE)).toBe(0)
  })
})
