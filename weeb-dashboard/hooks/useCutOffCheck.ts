import { useEffect } from "react"
import type { Svg } from "@/lib/db/schema"
import { keepReading } from "@/lib/utils/keep-reading"
import { generationStuckAt } from "@/lib/utils/stuck-generation"

/** A page that is opening reads the cards itself: that answer gets this long to land first. */
const OPENING_MS = 3000

const RETRY_MS = 30_000

/**
 * Reads the cards again once one of them has been "generating" past the limit since they were
 * last read, which tells a generation that was cut off from one that ended meanwhile (see
 * `asShown`). One read per card that gets there, repeated while it fails.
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
    // A read that lands moves `next`, which stops this.
    return keepReading(read, { from: Math.max(Date.now() + OPENING_MS, next + 1000), retry: RETRY_MS })
    // Not `read`, a new function on every render: a read that failed would start over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next])
}
