import { useEffect, useState } from "react"
import { svgApi } from "@/lib/api"
import type { TileManifestEntry } from "@/lib/utils/tiles"

interface StoredTiles {
  tiles: TileManifestEntry[]
  /** The card has a phone version. */
  narrow: boolean
}

const NOTHING: StoredTiles = { tiles: [], narrow: false }

/** How long before a server that did not answer is asked again. */
const AGAIN_MS = [1_000, 2_000]

/**
 * What the last generation stored next to the card, for its snippets. Read from what was
 * stored, not from the card's config, which may have changed since. `waiting` until the server
 * answers for this generation: before that it is what is known of the one before, or nothing,
 * and none of it is to be copied. Asked three times in vain, there are no tiles.
 */
export function useStoredTiles(svgId: string | null, generatedAt: string | null): StoredTiles & { waiting: boolean } {
  const [read, setRead] = useState<{ svgId: string; generatedAt: string | null; stored: StoredTiles } | null>(null)

  useEffect(() => {
    if (!svgId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const ask = (failures: number) =>
      svgApi
        .tiles(svgId)
        .then((stored) => {
          if (!cancelled) setRead({ svgId, generatedAt, stored })
        })
        .catch(() => {
          if (cancelled) return
          const pause = AGAIN_MS[failures]
          if (pause !== undefined) {
            timer = setTimeout(() => void ask(failures + 1), pause)
            return
          }
          // The place of a tile is its address: links of before could open another site than the image shows
          setRead((last) => ({
            svgId,
            generatedAt,
            stored: { tiles: [], narrow: last?.svgId === svgId && last.stored.narrow },
          }))
        })
    void ask(0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // Again after each generation, which may have changed them.
  }, [svgId, generatedAt])

  const known = read && read.svgId === svgId ? read : null
  return { ...(known?.stored ?? NOTHING), waiting: svgId !== null && known?.generatedAt !== generatedAt }
}
