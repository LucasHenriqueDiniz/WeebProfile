import { useEffect, useReducer } from "react"
import type { Svg } from "@/lib/db/schema"
import { generationStuckAt } from "@/lib/utils/stuck-generation"

/**
 * Whether the card is "generating" for so long that the generation was cut off. On a page
 * left open it turns true by itself when the limit passes.
 */
export function useStuckGeneration(svg: Pick<Svg, "status" | "updatedAt"> | null): boolean {
  const [, redraw] = useReducer((count: number) => count + 1, 0)
  const stuckAt = svg?.status === "generating" ? generationStuckAt(svg.updatedAt) : null
  const stuck = stuckAt !== null && Date.now() > stuckAt

  useEffect(() => {
    if (stuckAt === null || stuck) return
    const timer = setTimeout(redraw, stuckAt - Date.now() + 1)
    return () => clearTimeout(timer)
  }, [stuckAt, stuck])

  return stuck
}
