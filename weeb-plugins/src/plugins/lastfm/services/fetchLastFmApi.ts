/**
 * Serviço de fetch de dados do LastFM via API oficial
 *
 * Documentação: https://www.last.fm/api
 */

import type { LastFmData, LastFmFeaturedTrack, LastFmTrack, LastFmArtist, LastFmAlbum, TopTrack } from "../types"
import { fetchJson, buildQueryString } from "../../shared/utils/api"
import { ApiError } from "../../shared/utils/errors"
import { urlToDataUriDirect } from "../../../utils/image-to-base64"
import { getArtistImageFallback, isLastFmFallbackImage } from "./artistImageFallback"

const LASTFM_API_BASE = "https://ws.audioscrobbler.com/2.0/"

// No decode/resize happens anymore -- this is just an upper bound on the raw download.
// Last.fm's own images (small/medium) are a few KB; this leaves generous headroom
// without allowing passthrough of an arbitrarily large image.
const LASTFM_IMAGE_MAX_BYTES = 100_000

/**
 * Picks the smallest real image Last.fm actually provided, never the largest.
 * Last.fm's `image` array sizes, smallest to largest: small, medium, large, extralarge, mega.
 */
function smallestLastFmImage(images?: Array<{ "#text": string; size: string }>): string | undefined {
  if (!images || images.length === 0) return undefined
  return (
    images.find((img) => img.size === "small")?.["#text"] ||
    images.find((img) => img.size === "medium")?.["#text"] ||
    images[0]?.["#text"]
  )
}

/** Last.fm sends a list of one item as the item itself (docs/apis/lastfm.md, 13.3). */
function toArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

/**
 * Converte período da API para label legível
 */
function getPeriodLabel(period: "overall" | "7day" | "1month" | "3month" | "6month" | "12month"): string {
  const labels: Record<string, string> = {
    overall: "All time",
    "7day": "Last 7 days",
    "1month": "Last month",
    "3month": "Last 3 months",
    "6month": "Last 6 months",
    "12month": "Last year",
  }
  return labels[period] || "All time"
}

/**
 * Tipos de resposta da API do LastFM
 */
interface LastFmApiResponse<_T> {
  recenttracks?: {
    track?: Array<{
      name: string
      artist: { "#text": string }
      date?: { uts: string; "#text": string }
      image?: Array<{ "#text": string; size: string }>
    }>
    "@attr": {
      user: string
      total: string
    }
  }
  topartists?: {
    artist?: Array<{
      name: string
      playcount: string
      image?: Array<{ "#text": string; size: string }>
    }>
    "@attr": {
      user: string
      total: string
    }
  }
  topalbums?: {
    album?: Array<{
      name: string
      artist: { name: string }
      playcount: string
      image?: Array<{ "#text": string; size: string }>
    }>
    "@attr": {
      user: string
      total: string
    }
  }
  toptracks?: {
    track?: Array<{
      name: string
      artist: { name: string }
      playcount: string
      image?: Array<{ "#text": string; size: string }>
    }>
    "@attr": {
      user: string
      total: string
    }
  }
  track?: {
    album?: { image?: Array<{ "#text": string; size: string }> }
  }
  user?: {
    name: string
    playcount: string
    artist_count: string
    lovedtracks: string
  }
  error?: number
  message?: string
}

/** Last.fm's code for a key whose owner does not pay for Pro. */
const PRO_REQUIRED = 33

/**
 * Last.fm says why it refused only in the body (`{"error":33,"message":"Pro Required - ..."}`);
 * the status line is a bare "403 Forbidden".
 *
 * Since 01/12/2026 it answers its reading methods only to keys whose owner has an active
 * Pro subscription: https://support.last.fm/t/api-keys-will-require-pro-from-1st-december/121030
 * The dashboard recognizes the "Last.fm Pro" of this message to translate it
 * (weeb-dashboard/lib/plugins/generation-error.ts).
 */
function lastFmError(code: number, message: string | undefined): Error {
  if (code === PRO_REQUIRED) {
    return new ApiError(
      "Last.fm only answers API keys whose owner has an active Last.fm Pro subscription, since December 1, 2026. " +
        "Subscribe with the account that created this key, or use a key from an account that has Pro.",
      code,
      "LastFM"
    )
  }
  return new ApiError(`Last.fm refused the request: ${message || "no reason given"} (error ${code})`, code, "LastFM")
}

async function lastFmGet<T extends LastFmApiResponse<unknown>>(params: string): Promise<T> {
  let response: T
  try {
    response = await fetchJson<T>(`${LASTFM_API_BASE}${params}`)
  } catch (error) {
    const refusal = error instanceof ApiError ? parseRefusal(error.responseBody) : null
    if (refusal) throw lastFmError(refusal.error, refusal.message)
    throw error
  }
  if (response.error) throw lastFmError(response.error, response.message)
  return response
}

function parseRefusal(body: string | undefined): { error: number; message?: string } | null {
  try {
    const parsed = JSON.parse(body ?? "") as { error?: unknown; message?: unknown } | null
    if (typeof parsed?.error !== "number") return null
    return { error: parsed.error, message: typeof parsed.message === "string" ? parsed.message : undefined }
  } catch {
    return null
  }
}

/**
 * Busca recent tracks do LastFM
 */
async function fetchRecentTracks(apiKey: string, username: string, limit = 50): Promise<LastFmTrack[]> {
  const params = buildQueryString({
    method: "user.getrecenttracks",
    user: username,
    api_key: apiKey,
    format: "json",
    limit: Math.min(limit, 50), // Limite máximo para exibição: 50
  })

  const response = await lastFmGet<LastFmApiResponse<LastFmTrack[]>>(params)

  const tracks = toArray(response.recenttracks?.track)

  return tracks.map((track) => {
    const image = smallestLastFmImage(track.image)

    return {
      track: track.name,
      artist: track.artist["#text"],
      date: track.date?.["#text"] || "now",
      image,
    }
  })
}

/**
 * Busca top artists do LastFM
 */
async function fetchTopArtists(
  apiKey: string,
  username: string,
  period: "overall" | "7day" | "1month" | "3month" | "6month" | "12month" = "overall",
  limit = 50
): Promise<LastFmArtist[]> {
  const params = buildQueryString({
    method: "user.gettopartists",
    user: username,
    api_key: apiKey,
    format: "json",
    period,
    limit: Math.min(limit, 50), // Limite máximo para exibição: 50
  })

  const response = await lastFmGet<LastFmApiResponse<LastFmArtist[]>>(params)

  const artists = toArray(response.topartists?.artist)

  // Mapear artistas com suas imagens do Last.fm
  const artistsWithImages = artists.map((artist) => {
    const image = smallestLastFmImage(artist.image)

    return {
      artist: artist.name,
      totalPlays: artist.playcount,
      image,
    }
  })

  // Aplicar fallback para imagens que são padrão do Last.fm
  // Fazemos em paralelo mas com throttle já implementado no serviço
  const artistsWithFallback = await Promise.all(
    artistsWithImages.map(async (artist) => {
      const fallbackImage = await getArtistImageFallback(artist.artist, artist.image)
      return {
        ...artist,
        image: fallbackImage || artist.image, // Usa fallback se encontrou, senão mantém original
      }
    })
  )

  return artistsWithFallback
}

/**
 * Busca top albums do LastFM
 */
async function fetchTopAlbums(
  apiKey: string,
  username: string,
  period: "overall" | "7day" | "1month" | "3month" | "6month" | "12month" = "overall",
  limit = 50
): Promise<LastFmAlbum[]> {
  const params = buildQueryString({
    method: "user.gettopalbums",
    user: username,
    api_key: apiKey,
    format: "json",
    period,
    limit: Math.min(limit, 50), // Limite máximo para exibição: 50
  })

  const response = await lastFmGet<LastFmApiResponse<LastFmAlbum[]>>(params)

  const albums = toArray(response.topalbums?.album)

  return albums.map((album) => {
    const image = smallestLastFmImage(album.image)

    return {
      album: album.name,
      artist: album.artist.name,
      plays: album.playcount,
      image,
    }
  })
}

/**
 * Busca top tracks do LastFM
 */
async function fetchTopTracks(
  apiKey: string,
  username: string,
  period: "overall" | "7day" | "1month" | "3month" | "6month" | "12month" = "overall",
  limit = 50
): Promise<TopTrack[]> {
  const params = buildQueryString({
    method: "user.gettoptracks",
    user: username,
    api_key: apiKey,
    format: "json",
    period,
    limit: Math.min(limit, 50), // Limite máximo para exibição: 50
  })

  const response = await lastFmGet<LastFmApiResponse<TopTrack[]>>(params)

  const tracks = toArray(response.toptracks?.track)

  return tracks.map((track) => {
    const image = smallestLastFmImage(track.image)

    return {
      track: track.name,
      artist: track.artist.name,
      plays: track.playcount,
      image,
    }
  })
}

/**
 * The cover of a track's album. Last.fm answers `user.gettoptracks` with the same gray star
 * for every track; the album comes only from `track.getInfo`. Without it the row keeps the
 * empty place of a cover, so a failure here does not fail the card.
 */
async function fetchTrackCover(apiKey: string, { track, artist }: TopTrack): Promise<string | undefined> {
  const params = buildQueryString({ method: "track.getInfo", track, artist, api_key: apiKey, format: "json" })
  try {
    const response = await lastFmGet<LastFmApiResponse<never>>(params)
    const image = smallestLastFmImage(response.track?.album?.image)
    return isLastFmFallbackImage(image) ? undefined : image
  } catch {
    return undefined
  }
}

/**
 * The track played most of all time, which the statistics show under their totals. The totals
 * are drawn without it when Last.fm does not answer this one.
 */
async function fetchFeaturedTrack(
  apiKey: string,
  username: string,
  overall: Promise<TopTrack[]> | undefined,
  showsCover: boolean
): Promise<LastFmFeaturedTrack | null> {
  try {
    const [top] = await (overall ?? fetchTopTracks(apiKey, username, "overall", 1))
    if (!top) return null
    const { track, artist } = top
    if (!showsCover) return { track, artist }
    return { track, artist, image: isLastFmFallbackImage(top.image) ? await fetchTrackCover(apiKey, top) : top.image }
  } catch (error) {
    console.warn("[LastFM] No top track:", error instanceof Error ? error.name : error)
    return null
  }
}

/**
 * Busca informações do usuário (statistics)
 */
async function fetchUserInfo(
  apiKey: string,
  username: string
): Promise<{ totalScrobbles: string; totalArtists: string; lovedTracks: string }> {
  const params = buildQueryString({
    method: "user.getinfo",
    user: username,
    api_key: apiKey,
    format: "json",
  })

  const response = await lastFmGet<LastFmApiResponse<never>>(params)

  const user = response.user
  if (!user) {
    throw new ApiError("User not found", 404, "LastFM")
  }

  return {
    totalScrobbles: user.playcount || "0",
    totalArtists: user.artist_count || "0",
    lovedTracks: user.lovedtracks || "0",
  }
}

/**
 * Converte URLs de imagens para data URI recursivamente: fetch -> ArrayBuffer -> base64
 * dos mesmos bytes, sem Photon/Sharp/resize/recompressão. Em falha, retorna null (nunca
 * a URL original) -- sem fallback silencioso para uma variante maior.
 */
async function convertImageUrlsToBase64(data: any): Promise<any> {
  if (Array.isArray(data)) {
    return Promise.all(data.map((item) => convertImageUrlsToBase64(item)))
  }

  if (data && typeof data === "object") {
    const result: any = {}
    for (const [key, value] of Object.entries(data)) {
      if (
        key === "image" &&
        typeof value === "string" &&
        (value.startsWith("http://") || value.startsWith("https://"))
      ) {
        try {
          result[key] = (await urlToDataUriDirect(value, { maxBytes: LASTFM_IMAGE_MAX_BYTES })).dataUri
        } catch (error: any) {
          console.warn(`  ⚠️  Erro ao converter imagem do LastFM:`, error?.name || error?.message)
          result[key] = null
        }
      } else {
        result[key] = await convertImageUrlsToBase64(value)
      }
    }
    return result
  }

  return data
}

/**
 * Busca todos os dados do LastFM via API
 */
export async function fetchLastFmDataFromApi(
  apiKey: string,
  username: string,
  config: {
    recent_tracks_max?: number
    top_artists_max?: number
    top_albums_max?: number
    top_tracks_max?: number
    statistics_hide_featured_track?: boolean
    /** The terminal style draws no picture. */
    style?: string
    top_artists_period?: "overall" | "7day" | "1month" | "3month" | "6month" | "12month"
    top_albums_period?: "overall" | "7day" | "1month" | "3month" | "6month" | "12month"
    top_tracks_period?: "overall" | "7day" | "1month" | "3month" | "6month" | "12month"
    sections: string[]
  }
): Promise<LastFmData> {
  const hasRecentTracks = config.sections.includes("recent_tracks")
  const hasTopArtists = config.sections.some((s) => s.includes("top_artists"))
  const hasTopAlbums = config.sections.some((s) => s.includes("top_albums"))
  const hasTopTracks = config.sections.some((s) => s.includes("top_tracks"))
  const hasStatistics = config.sections.includes("statistics")

  const tracksPeriod = config.top_tracks_period || "overall"
  const topTracksRequest = hasTopTracks
    ? fetchTopTracks(apiKey, username, tracksPeriod, config.top_tracks_max || 50)
    : undefined

  // Buscar dados em paralelo
  const [recentTracks, topArtists, topAlbums, topTracks, statistics, featuredTrack] = await Promise.all([
    hasRecentTracks ? fetchRecentTracks(apiKey, username, config.recent_tracks_max || 50) : Promise.resolve([]),
    hasTopArtists
      ? fetchTopArtists(apiKey, username, config.top_artists_period || "overall", config.top_artists_max || 50)
      : Promise.resolve([]),
    hasTopAlbums
      ? fetchTopAlbums(apiKey, username, config.top_albums_period || "overall", config.top_albums_max || 50)
      : Promise.resolve([]),
    topTracksRequest ?? [],
    hasStatistics
      ? fetchUserInfo(apiKey, username)
      : Promise.resolve({ totalScrobbles: "0", totalArtists: "0", lovedTracks: "0" }),
    hasStatistics && !config.statistics_hide_featured_track
      ? fetchFeaturedTrack(
          apiKey,
          username,
          tracksPeriod === "overall" ? topTracksRequest : undefined,
          config.style !== "terminal"
        )
      : null,
  ])

  const rawData: LastFmData = {
    recentTracks,
    topArtists,
    topAlbums,
    topTracks,
    statistics,
    featuredTrack,
    topArtistsInterval: getPeriodLabel(config.top_artists_period || "overall"),
    topAlbumsInterval: getPeriodLabel(config.top_albums_period || "overall"),
    topTracksInterval: getPeriodLabel(tracksPeriod),
  }

  // Converter todas as URLs de imagens para base64
  return (await convertImageUrlsToBase64(rawData)) as LastFmData
}
