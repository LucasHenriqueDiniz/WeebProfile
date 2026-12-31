import { useEffect, useState } from "react"
import { svgApi } from "@/lib/api"
import type { TileManifestEntry } from "@/lib/utils/tiles"

interface StoredTiles {
  tiles: TileManifestEntry[]
  /** The card has a phone version. */
  narrow: boolean
}

const NOTHING: StoredTiles = { tiles: [], narrow: false }

/**
 * What the last generation stored next to the card, for its snippets. Read from what was
 * stored, not from the card's config, which may have changed since. Nothing while `svgId` is
 * null or the answer has not arrived.
 */
export function useStoredTiles(svgId: string | null, generatedAt: string | null): StoredTiles {
  const [read, setRead] = useState<(StoredTiles & { svgId: string }) | null>(null)

  useEffect(() => {
    if (!svgId) return
    let cancelled = false
    svgApi
      .tiles(svgId)
      .then((stored) => {
        if (!cancelled) setRead({ ...stored, svgId })
      })
      .catch(() => {
        if (!cancelled) setRead(null)
      })
    return () => {
      cancelled = true
    }
    // Again after each generation, which may have changed them.
  }, [svgId, generatedAt])

  return read && read.svgId === svgId ? read : NOTHING
}
