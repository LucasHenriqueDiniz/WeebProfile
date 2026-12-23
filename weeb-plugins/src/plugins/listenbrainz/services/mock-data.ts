import type { LastFmData } from "../../lastfm/types"
import { coverUrl } from "./covers"

/**
 * Albums among the most played by everyone on ListenBrainz (22/12/2026), not by one person:
 * artist, album, one of its tracks, and the two ids of the cover.
 */
const ALBUMS: Array<[artist: string, album: string, track: string, release: string, cover: number]> = [
  ["Daft Punk", "Discovery", "One More Time", "bd3bb36e-16c8-438f-850e-dfbf4d1478f0", 32131859683],
  ["Gorillaz", "Demon Days", "Feel Good Inc.", "2968b394-7ca8-3b6a-a3ec-a0239adb01c9", 4436715369],
  ["Linkin Park", "Meteora", "Numb", "e9b5c5ad-d91e-39d0-89fc-b8ac312bcc55", 36932158980],
  ["Radiohead", "In Rainbows", "Weird Fishes/Arpeggi", "ea92a194-2d60-35c7-9d56-0e1dba20cd45", 31783220115],
  ["Toby Fox", "UNDERTALE", "MEGALOVANIA", "be37a91e-d5db-4c27-994c-0390d14d4396", 23498100643],
  ["Tame Impala", "Currents", "The Less I Know the Better", "b9410b9a-cb64-41ac-b863-fa95f8eb51ea", 25489083340],
  ["System of a Down", "Toxicity", "Chop Suey!", "929ab33e-0e04-4c81-8027-b456b2c9ed4f", 2813366681],
  ["M83", "Hurry Up, We’re Dreaming", "Midnight City", "2651f1c2-1f99-4c7b-a62e-6a7fb8b71914", 32131887065],
  ["Paramore", "RIOT!", "Misery Business", "ee29522b-a500-4167-973b-0503c49e1588", 32138702110],
  ["Arctic Monkeys", "AM", "Do I Wanna Know?", "55171afe-440e-4c63-947c-e49074f3d5b5", 32131848311],
  ["C418", "Minecraft - Volume Alpha", "Sweden", "16688ad4-7df2-41f1-8ca8-d8f1e7256ae9", 38645210421],
  [
    "My Chemical Romance",
    "The Black Parade",
    "Welcome to the Black Parade",
    "d09de1f8-0ad8-37cc-ac71-342890279916",
    41758125969,
  ],
  ["The Killers", "Hot Fuss", "Mr. Brightside", "3127c6af-617f-4d82-9002-6cc74ab8648d", 2077878547],
  ["Evanescence", "Fallen", "Bring Me to Life", "f1f737d3-1576-389b-b92e-d42c078ee6e5", 9429477742],
  ["MGMT", "Oracular Spectacular", "Kids", "53423ced-f942-4b41-bb9a-1ed1cdf2dec3", 37958031135],
  [
    "Muse",
    "Black Holes and Revelations",
    "Supermassive Black Hole",
    "fe0bf96c-a56d-45e8-9c0f-6785022ef998",
    25004873802,
  ],
  ["Green Day", "American Idiot", "American Idiot", "dd7cbde9-bffc-467f-8a39-bda4ea2d0633", 4783139448],
  ["Pink Floyd", "The Dark Side of the Moon", "Time", "7f6d3088-837d-495e-905f-be5c70ac2d82", 2982550150],
  ["Massive Attack", "Mezzanine", "Teardrop", "2fa63133-a4c9-3f41-8deb-162189de83ff", 8202631241],
  ["Fleetwood Mac", "Rumours", "Dreams", "89c1282b-257a-4a17-a870-433ce249f504", 38713882579],
]

const MOCK = ALBUMS.map(([artist, album, track, release, cover], index) => ({
  artist,
  album,
  track,
  image: coverUrl({ caa_release_mbid: release, caa_id: cover }),
  // From 1284 down, each step smaller than the one before it.
  plays: Math.round(1284 / (1 + index * 0.16)),
}))

/** Another order for each list, so the card does not repeat the same five covers in all of them. */
const from = (start: number): typeof MOCK => [...MOCK.slice(start), ...MOCK.slice(0, start)]

/** The plays go with the position, whatever the order of the list. */
const plays = (index: number, share: number): string => String(Math.round((MOCK[index]?.plays ?? 0) * share))

interface MockOptions {
  recentTracks: number
  topArtists: number
  topAlbums: number
  topTracks: number
  periods: { topArtists: string; topAlbums: string; topTracks: string }
}

export function getMockListenBrainzData(options: MockOptions): LastFmData {
  const featured = MOCK[9]!
  return {
    recentTracks: from(12)
      .slice(0, options.recentTracks)
      .map(({ track, artist, image }, index) => ({
        track,
        artist,
        image,
        date:
          index === 0
            ? "now"
            : `22 Dec 2026, ${String(20 - Math.floor(index / 3)).padStart(2, "0")}:${String(52 - (index % 3) * 17).padStart(2, "0")}`,
      })),
    topArtists: MOCK.slice(0, options.topArtists).map(({ artist, image }, index) => ({
      artist,
      image,
      totalPlays: plays(index, 1),
    })),
    topAlbums: from(5)
      .slice(0, options.topAlbums)
      .map(({ album, artist, image }, index) => ({ album, artist, image, plays: plays(index, 0.6) })),
    topTracks: from(9)
      .slice(0, options.topTracks)
      .map(({ track, artist, image }, index) => ({ track, artist, image, plays: plays(index, 0.12) })),
    statistics: { totalScrobbles: "18342", totalArtists: "1207", lovedTracks: "86" },
    // The most played track, which is also the first of the top tracks.
    featuredTrack: { track: featured.track, artist: featured.artist, image: featured.image },
    topArtistsInterval: options.periods.topArtists,
    topAlbumsInterval: options.periods.topAlbums,
    topTracksInterval: options.periods.topTracks,
  }
}
