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
 * stored, not from the card's config, which may have changed since. `waiting` until the server
 * answers for this generation: before that it is what is known of the one before, or nothing.
 */
export function useStoredTiles(svgId: string | null, generatedAt: string | null): StoredTiles & { waiting: boolean } {
  const [read, setRead] = useState<{ svgId: string; generatedAt: string | null; stored: StoredTiles } | null>(null)

  useEffect(() => {
    if (!svgId) return
    let cancelled = false
    svgApi
      .tiles(svgId)
      .then((stored) => {
        if (!cancelled) setRead({ svgId, generatedAt, stored })
      })
      .catch(() => {
        if (cancelled) return
        setRead((last) => ({ svgId, generatedAt, stored: last?.svgId === svgId ? last.stored : NOTHING }))
      })
    return () => {
      cancelled = true
    }
    // Again after each generation, which may have changed them.
  }, [svgId, generatedAt])

  const known = read && read.svgId === svgId ? read : null
  return { ...(known?.stored ?? NOTHING), waiting: svgId !== null && known?.generatedAt !== generatedAt }
}
