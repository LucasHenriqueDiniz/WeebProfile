import { beforeAll, describe, expect, it } from "vitest"
import type { LastFmData } from "../lastfm/types"
import { PluginManager } from "../manager"
import { type MeasuredCase, wrongHeights } from "../shared/measured-heights"

/**
 * Height of the ListenBrainz sections against what the browsers draw. The formula is the one
 * of Last.fm, and `lastfm/section-heights.test.ts` pins what both share; here is what only
 * this card has: three totals, a total that is not known, a line of text in an empty section
 * and the `grid` style with fewer than four items.
 *
 * `MEASURED` is what Chrome 159, Firefox 150 and WebKit 26.4 (Playwright 1.60) drew on
 * 22/12/2026, measured by `pnpm --filter @weeb/svg-generator audit:heights -- --variants
 * --engine=all --data-variants`: 1200 cases, all of them exact, of which these are a part.
 *
 * Measured again on 23/12/2026, after the default style was redrawn, in Chrome 159 and the same Firefox and WebKit.
 */

const take = <T>(list: T[], n: number): T[] => Array.from({ length: n }, (_, i) => ({ ...list[i % list.length]! }))
const items =
  (n: number) =>
  (m: LastFmData): LastFmData => ({
    ...m,
    topArtists: take(m.topArtists, n),
    topAlbums: take(m.topAlbums, n),
    topTracks: take(m.topTracks, n),
    recentTracks: take(m.recentTracks, n),
  })

const VARIANTS = {
  mock: (m: LastFmData): LastFmData => m,
  empty: (m: LastFmData): LastFmData => ({
    ...items(0)(m),
    featuredTrack: null,
    statistics: { totalScrobbles: "0", totalArtists: "0", lovedTracks: "0" },
  }),
  "1 item": items(1),
  "3 items": items(3),
  "artist count unknown": (m: LastFmData): LastFmData => ({
    ...m,
    statistics: { ...m.statistics, totalArtists: undefined },
  }),
  "no featured track": (m: LastFmData): LastFmData => ({ ...m, featuredTrack: null }),
}

const ALL = ["recent_tracks", "statistics", "top_artists", "top_albums", "top_tracks"]
const GRID = { top_artists_style: "grid", top_albums_style: "grid", top_tracks_style: "grid" }
const NO_TITLES = Object.fromEntries(ALL.map((section) => [`${section}_hide_title`, true]))

// prettier-ignore
const MEASURED: Array<MeasuredCase<keyof typeof VARIANTS>> = [
  [["recent_tracks"], "default", "half", "mock", {}, [310, 310, 310]],
  [["recent_tracks"], "terminal", "half", "mock", {}, [112, 112, 112]],
  [["recent_tracks"], "default", "full", "mock", {}, [310, 310, 310]],
  [["recent_tracks"], "terminal", "full", "mock", {}, [112, 112, 112]],
  [["recent_tracks"], "default", "half", "empty", {}, [68, 68, 68]],
  [["recent_tracks"], "terminal", "half", "empty", {}, [48, 48, 48]],
  [["recent_tracks"], "default", "full", "empty", {}, [68, 68, 68]],
  [["recent_tracks"], "terminal", "full", "empty", {}, [48, 48, 48]],
  [["recent_tracks"], "default", "half", "1 item", {}, [94, 94, 94]],
  [["recent_tracks"], "terminal", "half", "1 item", {}, [48, 48, 48]],
  [["recent_tracks"], "default", "full", "1 item", {}, [94, 94, 94]],
  [["recent_tracks"], "terminal", "full", "1 item", {}, [48, 48, 48]],
  [["statistics"], "default", "half", "mock", {}, [180, 180, 180]],
  [["statistics"], "terminal", "half", "mock", {}, [130, 130, 128]],
  [["statistics"], "default", "full", "mock", {}, [184, 184, 184]],
  [["statistics"], "terminal", "full", "mock", {}, [130, 130, 128]],
  [["statistics"], "default", "half", "empty", {}, [100, 100, 100]],
  [["statistics"], "terminal", "half", "empty", {}, [92, 92, 92]],
  [["statistics"], "default", "full", "empty", {}, [102, 102, 102]],
  [["statistics"], "terminal", "full", "empty", {}, [92, 92, 92]],
  [["statistics"], "default", "half", "artist count unknown", {}, [180, 180, 180]],
  [["statistics"], "terminal", "half", "artist count unknown", {}, [110, 110, 108]],
  [["statistics"], "default", "full", "artist count unknown", {}, [184, 184, 184]],
  [["statistics"], "terminal", "full", "artist count unknown", {}, [110, 110, 108]],
  [["statistics"], "default", "half", "no featured track", {}, [100, 100, 100]],
  [["statistics"], "terminal", "half", "no featured track", {}, [92, 92, 92]],
  [["statistics"], "default", "full", "no featured track", {}, [102, 102, 102]],
  [["statistics"], "terminal", "full", "no featured track", {}, [92, 92, 92]],
  [["top_artists"], "default", "half", "mock", {}, [252, 252, 252]],
  [["top_artists"], "terminal", "half", "mock", {}, [251, 251, 250]],
  [["top_artists"], "default", "full", "mock", {}, [252, 252, 252]],
  [["top_artists"], "terminal", "full", "mock", {}, [251, 251, 250]],
  [["top_artists"], "default", "half", "empty", {}, [68, 68, 68]],
  [["top_artists"], "terminal", "half", "empty", {}, [48, 48, 48]],
  [["top_artists"], "default", "full", "empty", {}, [68, 68, 68]],
  [["top_artists"], "terminal", "full", "empty", {}, [48, 48, 48]],
  [["top_artists"], "default", "half", "1 item", {}, [252, 252, 252]],
  [["top_artists"], "terminal", "half", "1 item", {}, [91, 91, 90]],
  [["top_artists"], "default", "full", "1 item", {}, [252, 252, 252]],
  [["top_artists"], "terminal", "full", "1 item", {}, [91, 91, 90]],
  [["top_albums"], "default", "half", "mock", {}, [252, 252, 252]],
  [["top_albums"], "terminal", "half", "mock", {}, [251, 251, 250]],
  [["top_albums"], "default", "full", "mock", {}, [252, 252, 252]],
  [["top_albums"], "terminal", "full", "mock", {}, [251, 251, 250]],
  [["top_albums"], "default", "half", "empty", {}, [68, 68, 68]],
  [["top_albums"], "terminal", "half", "empty", {}, [48, 48, 48]],
  [["top_albums"], "default", "full", "empty", {}, [68, 68, 68]],
  [["top_albums"], "terminal", "full", "empty", {}, [48, 48, 48]],
  [["top_tracks"], "default", "half", "mock", {}, [252, 252, 252]],
  [["top_tracks"], "terminal", "half", "mock", {}, [351, 351, 350]],
  [["top_tracks"], "default", "full", "mock", {}, [252, 252, 252]],
  [["top_tracks"], "terminal", "full", "mock", {}, [351, 351, 350]],
  [["top_tracks"], "default", "half", "empty", {}, [68, 68, 68]],
  [["top_tracks"], "terminal", "half", "empty", {}, [48, 48, 48]],
  [["top_tracks"], "default", "full", "empty", {}, [68, 68, 68]],
  [["top_tracks"], "terminal", "full", "empty", {}, [48, 48, 48]],
  [ALL, "default", "half", "mock", {}, [1246, 1246, 1246]],
  [ALL, "terminal", "half", "mock", {}, [1063, 1063, 1058]],
  [ALL, "default", "full", "mock", {}, [1250, 1250, 1250]],
  [ALL, "terminal", "full", "mock", {}, [1063, 1063, 1058]],
  [ALL, "default", "half", "empty", {}, [372, 372, 372]],
  [ALL, "terminal", "half", "empty", {}, [252, 252, 252]],
  [ALL, "default", "full", "empty", {}, [374, 374, 374]],
  [ALL, "terminal", "full", "empty", {}, [252, 252, 252]],
  [["top_artists"], "default", "half", "mock", GRID, [148, 148, 148]],
  [["top_artists"], "terminal", "half", "mock", GRID, [152, 152, 152]],
  [["top_artists"], "default", "full", "mock", GRID, [148, 148, 148]],
  [["top_artists"], "terminal", "full", "mock", GRID, [152, 152, 152]],
  [["top_artists"], "default", "half", "empty", GRID, [68, 68, 68]],
  [["top_artists"], "terminal", "half", "empty", GRID, [48, 48, 48]],
  [["top_artists"], "default", "full", "empty", GRID, [68, 68, 68]],
  [["top_artists"], "terminal", "full", "empty", GRID, [48, 48, 48]],
  [["top_artists"], "default", "half", "1 item", GRID, [252, 252, 252]],
  [["top_artists"], "terminal", "half", "1 item", GRID, [72, 72, 72]],
  [["top_artists"], "default", "full", "1 item", GRID, [252, 252, 252]],
  [["top_artists"], "terminal", "full", "1 item", GRID, [72, 72, 72]],
  [["top_artists"], "default", "half", "3 items", GRID, [252, 252, 252]],
  [["top_artists"], "terminal", "half", "3 items", GRID, [112, 112, 112]],
  [["top_artists"], "default", "full", "3 items", GRID, [252, 252, 252]],
  [["top_artists"], "terminal", "full", "3 items", GRID, [112, 112, 112]],
  [ALL, "default", "half", "mock", GRID, [934, 934, 934]],
  [ALL, "terminal", "half", "mock", GRID, [666, 666, 664]],
  [ALL, "default", "full", "mock", GRID, [938, 938, 938]],
  [ALL, "terminal", "full", "mock", GRID, [666, 666, 664]],
  [ALL, "default", "half", "empty", GRID, [372, 372, 372]],
  [ALL, "terminal", "half", "empty", GRID, [252, 252, 252]],
  [ALL, "default", "full", "empty", GRID, [374, 374, 374]],
  [ALL, "terminal", "full", "empty", GRID, [252, 252, 252]],
  [ALL, "default", "half", "1 item", GRID, [1030, 1030, 1030]],
  [ALL, "terminal", "half", "1 item", GRID, [362, 362, 360]],
  [ALL, "default", "full", "1 item", GRID, [1034, 1034, 1034]],
  [ALL, "terminal", "full", "1 item", GRID, [362, 362, 360]],
  [ALL, "default", "half", "3 items", GRID, [1138, 1138, 1138]],
  [ALL, "terminal", "half", "3 items", GRID, [514, 514, 512]],
  [ALL, "default", "full", "3 items", GRID, [1142, 1142, 1142]],
  [ALL, "terminal", "full", "3 items", GRID, [514, 514, 512]],
  [["recent_tracks"], "default", "half", "empty", NO_TITLES, [20, 20, 20]],
  [["recent_tracks"], "terminal", "half", "empty", NO_TITLES, [48, 48, 48]],
  [["recent_tracks"], "default", "full", "empty", NO_TITLES, [20, 20, 20]],
  [["recent_tracks"], "terminal", "full", "empty", NO_TITLES, [48, 48, 48]],
  [["statistics"], "default", "half", "empty", NO_TITLES, [50, 50, 50]],
  [["statistics"], "terminal", "half", "empty", NO_TITLES, [92, 92, 92]],
  [["statistics"], "default", "full", "empty", NO_TITLES, [50, 50, 50]],
  [["statistics"], "terminal", "full", "empty", NO_TITLES, [92, 92, 92]],
  [["top_artists"], "default", "half", "empty", NO_TITLES, [20, 20, 20]],
  [["top_artists"], "terminal", "half", "empty", NO_TITLES, [48, 48, 48]],
  [["top_artists"], "default", "full", "empty", NO_TITLES, [20, 20, 20]],
  [["top_artists"], "terminal", "full", "empty", NO_TITLES, [48, 48, 48]],
  [["top_albums"], "default", "half", "empty", NO_TITLES, [20, 20, 20]],
  [["top_albums"], "terminal", "half", "empty", NO_TITLES, [48, 48, 48]],
  [["top_albums"], "default", "full", "empty", NO_TITLES, [20, 20, 20]],
  [["top_albums"], "terminal", "full", "empty", NO_TITLES, [48, 48, 48]],
  [["top_tracks"], "default", "half", "empty", NO_TITLES, [20, 20, 20]],
  [["top_tracks"], "terminal", "half", "empty", NO_TITLES, [48, 48, 48]],
  [["top_tracks"], "default", "full", "empty", NO_TITLES, [20, 20, 20]],
  [["top_tracks"], "terminal", "full", "empty", NO_TITLES, [48, 48, 48]],
  [ALL, "default", "half", "empty", NO_TITLES, [130, 130, 130]],
  [ALL, "terminal", "half", "empty", NO_TITLES, [252, 252, 252]],
  [ALL, "default", "full", "empty", NO_TITLES, [130, 130, 130]],
  [ALL, "terminal", "full", "empty", NO_TITLES, [252, 252, 252]],
]

const plugin = PluginManager.getInstance().get("listenbrainz")!
let mock: LastFmData

beforeAll(async () => {
  mock = (await plugin.fetchData({ ...plugin.config, sections: ALL } as never, true, undefined, true)) as never
})

describe("listenbrainz section heights", () => {
  it("covers what Chrome, Firefox and WebKit draw, at most 2px over", () => {
    expect(wrongHeights(plugin, mock, VARIANTS, MEASURED)).toEqual([])
  })
})
