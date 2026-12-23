/** The longest wait between two reads that failed. */
const MAX_WAIT_MS = 5 * 60_000

/**
 * Makes a read again and again until it is stopped, which the caller does when one lands: at
 * `from`, then after a wait that starts at `retry` and doubles up to a limit, and right away
 * when the browser is back online, as after a laptop's sleep.
 */
export function keepReading(read: () => unknown, { from, retry }: { from: number; retry: number }): () => void {
  let wait = retry
  const next = () => {
    void read()
    timer = setTimeout(next, wait)
    wait = Math.min(wait * 2, MAX_WAIT_MS)
  }
  let timer = setTimeout(next, from - Date.now())

  const online = () => {
    if (Date.now() < from) return
    clearTimeout(timer)
    wait = retry
    next()
  }
  window.addEventListener("online", online)
  return () => {
    clearTimeout(timer)
    window.removeEventListener("online", online)
  }
}
