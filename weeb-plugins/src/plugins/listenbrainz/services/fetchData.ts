/**
 * ListenBrainz data (https://listenbrainz.org), in the shape the Last.fm components draw.
 * Everything here is public: the username is enough, and nobody has to pay for a key.
 */

import { DEFAULT_GRID_ITEMS } from "../../../templates/Default/DefaultGrid"
import type { LastFmData } from "../../lastfm/types"
import { upstreamFailure } from "../../shared/utils/errors"
import { type ListenBrainzConfig, type ListenBrainzPeriod, PERIOD_LABELS } from "../types"
import { getListenBrainz, ListenBrainzUserNotFound } from "./api"
import { type CoverIds, coverUrl, embedCovers } from "./covers"
import { getMockListenBrainzData } from "./mock-data"

/**
 * The dashboard gives up on a card after 60 s. The calls get 35 of them and the covers what is
 * left of 50, so the slowest card is ready in 50 s, or fails as the service being down in 35.
 * With the five sections there are 7 calls (10 when every period is different), one a second at
 * best; measured on 22/12/2026 each took 0.7 to 1.8 s.
 */
const API_BUDGET_MS = 35_000
const TOTAL_BUDGET_MS = 50_000

const DEFAULT_ITEMS = 5
const MAX_ITEMS = 20
/** The albums searched for the cover of each artist, who has no picture in the API. */
const RELEASES_FOR_ARTISTS = 100
/** A listen of the track playing now, if it started this long ago at most, is the same play. */
const LONGEST_PLAY_S = 15 * 60

interface Listen {
  listened_at?: number
  track_metadata?: { track_name?: string; artist_name?: string; mbid_mapping?: CoverIds | null }
}
interface Listens {
  payload?: { count?: number; listens?: Listen[] }
}
interface TopArtist {
  artist_mbid?: string | null
  artist_name: string
  listen_count: number
}
interface TopRelease extends CoverIds {
  artist_mbids?: string[] | null
  artist_name: string
  release_name: string
  listen_count: number
}
interface TopRecording extends CoverIds {
  artist_name: string
  track_name: string
  listen_count: number
}
interface Stats {
  artists?: TopArtist[]
  releases?: TopRelease[]
  recordings?: TopRecording[]
  total_artist_count?: number
}
type StatsEntity = "artists" | "releases" | "recordings"

/** How many items a section shows: 5 unless the option says otherwise, 20 at most. */
export function itemLimit(value: unknown): number {
  const limit = Math.floor(Number(value))
  return limit >= 1 ? Math.min(limit, MAX_ITEMS) : DEFAULT_ITEMS
}

function periodOf(value: unknown): ListenBrainzPeriod {
  return typeof value === "string" && Object.hasOwn(PERIOD_LABELS, value) ? (value as ListenBrainzPeriod) : "all_time"
}

/** "28 Dec 2025, 20:37", in UTC, as Last.fm writes it. */
function listenDate(seconds: number | undefined): string {
  const date = new Date((seconds ?? Number.NaN) * 1_000)
  if (Number.isNaN(date.getTime())) return ""
  return date.toUTCString().replace(/^\w+, (.+ \d{4}) (\d\d:\d\d):.*$/, "$1, $2")
}

function toTrack(listen: Listen, date: string): LastFmData["recentTracks"][number] {
  const track = listen.track_metadata
  // A listen that ListenBrainz did not match to a release has no `mbid_mapping`, so no cover.
  return {
    track: track?.track_name ?? "",
    artist: track?.artist_name ?? "",
    date,
    image: coverUrl(track?.mbid_mapping),
  }
}

/** The cover of the artist's most played album that has one. `releases` comes most played first. */
function artistCover(artist: TopArtist, releases: TopRelease[]): string | null {
  for (const release of releases) {
    const same = artist.artist_mbid
      ? release.artist_mbids?.includes(artist.artist_mbid)
      : release.artist_name === artist.artist_name
    const cover = same ? coverUrl(release) : null
    if (cover) return cover
  }
  return null
}

/**
 * The track playing now, then the listens. Players send a listen halfway through the track, so
 * the newest one may be the track still playing: it is not listed twice.
 */
function recentListens(playing: Listen[], listens: Listen[]): LastFmData["recentTracks"] {
  const [now] = playing
  const [newest, ...older] = listens
  const samePlay =
    now?.track_metadata?.track_name === newest?.track_metadata?.track_name &&
    now?.track_metadata?.artist_name === newest?.track_metadata?.artist_name &&
    Date.now() / 1_000 - (newest?.listened_at ?? 0) < LONGEST_PLAY_S
  return [
    ...playing.map((listen) => toTrack(listen, "now")),
    ...(samePlay ? older : listens).map((listen) => toTrack(listen, listenDate(listen.listened_at))),
  ]
}

/**
 * The items without the covers their section has no room for: they would take the time of the
 * ones it draws. The styles are the ones of TopItems.
 */
function onlyDrawnCovers<T extends { image?: string | null }>(items: T[], style: unknown, size: unknown): T[] {
  let drawn = DEFAULT_GRID_ITEMS[size === "full" ? "full" : "half"]
  if (style === "list") drawn = items.length
  // Whole rows of four; with fewer items the section is drawn in the default style.
  if (style === "grid" && items.length >= 4) drawn = items.length - (items.length % 4)
  return items.map((item, index) => (index < drawn ? item : { ...item, image: null }))
}

async function fetchFromApi(username: string, config: ListenBrainzConfig, deadline: number): Promise<LastFmData> {
  const user = encodeURIComponent(username)
  const shows = (section: string): boolean => config.sections?.includes(section) ?? false
  const ne = config.nonEssential ?? {}
  // The terminal style draws no picture.
  const showsCovers = config.style !== "terminal"

  const recentMax = itemLimit(ne.recent_tracks_max)
  const artistsMax = itemLimit(ne.top_artists_max)
  const albumsMax = itemLimit(ne.top_albums_max)
  const tracksMax = itemLimit(ne.top_tracks_max)
  const artistsPeriod = periodOf(ne.top_artists_period)
  const albumsPeriod = periodOf(ne.top_albums_period)
  const tracksPeriod = periodOf(ne.top_tracks_period)
  const showsFeatured = shows("statistics") && !ne.statistics_hide_featured_track

  // One call for each statistic and period, with the largest count that any section needs.
  const counts = new Map<string, number>()
  const need = (entity: StatsEntity, period: ListenBrainzPeriod, count: number): void => {
    const path = `${entity}?range=${period}`
    counts.set(path, Math.max(count, counts.get(path) ?? 0))
  }
  if (shows("statistics")) need("artists", "all_time", 1)
  if (showsFeatured) need("recordings", "all_time", 1)
  if (shows("top_artists")) need("artists", artistsPeriod, artistsMax)
  if (shows("top_artists") && showsCovers) need("releases", artistsPeriod, RELEASES_FOR_ARTISTS)
  if (shows("top_albums")) need("releases", albumsPeriod, albumsMax)
  if (shows("top_tracks")) need("recordings", tracksPeriod, tracksMax)

  let recentTracks: LastFmData["recentTracks"] = []
  if (shows("recent_tracks")) {
    const playing = await getListenBrainz<Listens>(`user/${user}/playing-now`, deadline)
    const listens = await getListenBrainz<Listens>(`user/${user}/listens?count=${recentMax}`, deadline)
    recentTracks = recentListens(playing?.payload?.listens ?? [], listens?.payload?.listens ?? []).slice(0, recentMax)
  }

  let listenCount = 0
  let lovedTracks = 0
  if (shows("statistics")) {
    listenCount = (await getListenBrainz<Listens>(`user/${user}/listen-count`, deadline))?.payload?.count ?? 0
    const loved = `feedback/user/${user}/get-feedback?score=1&count=1`
    lovedTracks = (await getListenBrainz<{ total_count?: number }>(loved, deadline))?.total_count ?? 0
  }

  const answers = new Map<string, Stats>()
  for (const [path, count] of counts) {
    const answer = await getListenBrainz<{ payload?: Stats }>(`stats/user/${user}/${path}&count=${count}`, deadline)
    answers.set(path, answer?.payload ?? {})
  }
  const stats = (entity: StatsEntity, period: ListenBrainzPeriod): Stats =>
    answers.get(`${entity}?range=${period}`) ?? {}

  // A new account has listens hours before it has statistics. Until then its number of artists
  // is not known, which is not the same as 0.
  const artistCount = stats("artists", "all_time").total_artist_count ?? (listenCount === 0 ? 0 : undefined)
  const [featured] = showsFeatured ? (stats("recordings", "all_time").recordings ?? []) : []

  const topArtists = shows("top_artists") ? (stats("artists", artistsPeriod).artists ?? []).slice(0, artistsMax) : []
  const topAlbums = shows("top_albums") ? (stats("releases", albumsPeriod).releases ?? []).slice(0, albumsMax) : []
  const topTracks = shows("top_tracks") ? (stats("recordings", tracksPeriod).recordings ?? []).slice(0, tracksMax) : []

  return {
    recentTracks,
    topArtists: onlyDrawnCovers(
      topArtists.map((artist) => ({
        artist: artist.artist_name,
        totalPlays: String(artist.listen_count),
        image: artistCover(artist, stats("releases", artistsPeriod).releases ?? []),
      })),
      ne.top_artists_style,
      config.size
    ),
    topAlbums: onlyDrawnCovers(
      topAlbums.map((release) => ({
        album: release.release_name,
        artist: release.artist_name,
        plays: String(release.listen_count),
        image: coverUrl(release),
      })),
      ne.top_albums_style,
      config.size
    ),
    topTracks: onlyDrawnCovers(
      topTracks.map((recording) => ({
        track: recording.track_name,
        artist: recording.artist_name,
        plays: String(recording.listen_count),
        image: coverUrl(recording),
      })),
      ne.top_tracks_style,
      config.size
    ),
    statistics: {
      totalScrobbles: String(listenCount),
      totalArtists: artistCount === undefined ? undefined : String(artistCount),
      lovedTracks: String(lovedTracks),
    },
    featuredTrack: featured
      ? { track: featured.track_name, artist: featured.artist_name, image: coverUrl(featured) }
      : null,
    topArtistsInterval: PERIOD_LABELS[artistsPeriod],
    topAlbumsInterval: PERIOD_LABELS[albumsPeriod],
    topTracksInterval: PERIOD_LABELS[tracksPeriod],
  }
}

export async function fetchListenBrainzData(
  config: ListenBrainzConfig,
  dev = false,
  previewMode = false
): Promise<LastFmData> {
  const start = Date.now()
  const embed = async (data: LastFmData): Promise<LastFmData> =>
    config.style === "terminal" ? data : embedCovers(data, start + TOTAL_BUDGET_MS)

  if (dev || previewMode) {
    const ne = config.nonEssential ?? {}
    const mock = getMockListenBrainzData({
      recentTracks: itemLimit(ne.recent_tracks_max),
      topArtists: itemLimit(ne.top_artists_max),
      topAlbums: itemLimit(ne.top_albums_max),
      topTracks: itemLimit(ne.top_tracks_max),
      periods: {
        topArtists: PERIOD_LABELS[periodOf(ne.top_artists_period)],
        topAlbums: PERIOD_LABELS[periodOf(ne.top_albums_period)],
        topTracks: PERIOD_LABELS[periodOf(ne.top_tracks_period)],
      },
    })
    return previewMode ? mock : embed(mock)
  }

  const username = String(config.username ?? "").trim()
  if (!username) throw new Error("ListenBrainz username is required")

  let data: LastFmData
  try {
    data = await fetchFromApi(username, config, start + API_BUDGET_MS)
  } catch (error) {
    if (error instanceof ListenBrainzUserNotFound) throw new Error(`ListenBrainz user "${username}" not found`)
    console.error("[ListenBrainz] Error fetching data:", error)
    throw upstreamFailure("ListenBrainz", error)
  }
  return embed(data)
}
