import { useEffect } from "react"
import type { Svg } from "@/lib/db/schema"
import { generationStuckAt } from "@/lib/utils/stuck-generation"

/** A page that is opening reads the cards itself: that answer gets this long to land first. */
const OPENING_MS = 3000

/** The wait before a failed read is made again; it doubles each time. */
const RETRY_MS = 30_000

/**
 * Reads the cards again once one of them has been "generating" past the limit since they were
 * last read, which tells a generation that was cut off from one that ended meanwhile (see
 * `asShown`). One read per card that gets there. One that fails is repeated, less and less
 * often, and right away when the browser is back online, as after a laptop's sleep.
 */
export function useCutOffCheck(
  svgs: Pick<Svg, "status" | "updatedAt">[],
  readAt: number | null,
  read: () => unknown
): void {
  const due = svgs
    .filter((svg) => svg.status === "generating")
    .map((svg) => generationStuckAt(svg.updatedAt))
    .filter((stuckAt) => stuckAt >= (readAt ?? 0))
  const next = due.length > 0 ? Math.min(...due) : null

  useEffect(() => {
    if (next === null) return
    let wait = RETRY_MS
    let timer: ReturnType<typeof setTimeout>
    // A read that lands moves `next`, which ends this.
    const check = () => {
      if (Date.now() <= next) return
      clearTimeout(timer)
      read()
      timer = setTimeout(check, wait)
      wait *= 2
    }
    timer = setTimeout(check, Math.max(OPENING_MS, next - Date.now() + 1000))
    window.addEventListener("online", check)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("online", check)
    }
    // Not `read`, a new function on every render: a read that failed would start over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next])
}
