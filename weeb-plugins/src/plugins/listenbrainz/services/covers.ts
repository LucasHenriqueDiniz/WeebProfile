/**
 * Album covers from the Cover Art Archive (https://coverartarchive.org), which is where
 * ListenBrainz points: no key, and its answers redirect to archive.org.
 */

import type { LastFmData } from "../../lastfm/types"
import { embedImageOrNull } from "../../../utils/image-to-base64"
import { pluginCacheGet, pluginCachePut } from "../../../utils/plugin-cache"

const COVER_ART_ARCHIVE = "https://coverartarchive.org/release/"
/** 250px is the smallest size it has: 5 to 29 KB in the six measured. */
const COVER_MAX_BYTES = 150_000
/** Measured on 22/12/2026: 3 to 4 s each, and one of six took 14 s. */
const COVER_TIMEOUT_MS = 8_000
/** A Worker keeps six connections open; with more, the rest wait with their timers running. */
const COVERS_AT_ONCE = 5

const MBID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** The two ids of a cover, as the API gives them next to a listen, an album or a track. */
export interface CoverIds {
  caa_id?: number | null
  caa_release_mbid?: string | null
}

export function coverUrl(ids: CoverIds | null | undefined): string | null {
  const { caa_id: id, caa_release_mbid: release } = ids ?? {}
  if (!release || !MBID.test(release) || !Number.isSafeInteger(id)) return null
  return `${COVER_ART_ARCHIVE}${release}/${id}-250.jpg`
}

/** A cover does not change, so it is kept: archive.org is too slow to ask it every night. */
async function embedCover(url: string, deadline: number): Promise<string | null> {
  const key = `listenbrainz/covers/${url.slice(COVER_ART_ARCHIVE.length)}`
  const kept = await pluginCacheGet(key)
  if (kept) return kept

  const timeout = Math.max(1, Math.min(COVER_TIMEOUT_MS, deadline - Date.now()))
  const cover = await embedImageOrNull(url, { maxBytes: COVER_MAX_BYTES, timeout, context: "listenbrainz" })
  if (cover) await pluginCachePut(key, cover)
  return cover
}

/**
 * The same data with every cover inside it. One that fails, or that did not start by
 * `deadline`, is null: the card goes out without it and tries again on the next generation.
 */
export async function embedCovers(data: LastFmData, deadline: number): Promise<LastFmData> {
  const items = [data.recentTracks, data.topArtists, data.topAlbums, data.topTracks, [data.featuredTrack]].flat()
  const waiting = [...new Set(items.flatMap((item) => item?.image ?? []))]
  const covers = new Map<string, string | null>()

  const work = async (): Promise<void> => {
    for (let url = waiting.shift(); url && Date.now() < deadline; url = waiting.shift()) {
      covers.set(url, await embedCover(url, deadline))
    }
  }
  await Promise.all(Array.from({ length: COVERS_AT_ONCE }, work))

  const withCover = <T extends { image?: string | null }>(item: T): T => ({
    ...item,
    image: (item.image && covers.get(item.image)) || null,
  })
  return {
    ...data,
    recentTracks: data.recentTracks.map(withCover),
    topArtists: data.topArtists.map(withCover),
    topAlbums: data.topAlbums.map(withCover),
    topTracks: data.topTracks.map(withCover),
    featuredTrack: data.featuredTrack ? withCover(data.featuredTrack) : data.featuredTrack,
  }
}
