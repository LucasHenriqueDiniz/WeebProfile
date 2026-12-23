import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { LastFmData } from "../lastfm/types"
import { PluginManager } from "../manager"

/**
 * An account without listens, or a period without them, is common on ListenBrainz: the API
 * answers 204. The card says so in place of the list. Last.fm draws nothing there, as before.
 */

const EMPTY: LastFmData = {
  recentTracks: [],
  topArtists: [],
  topAlbums: [],
  topTracks: [],
  statistics: { totalScrobbles: "0", totalArtists: undefined, lovedTracks: "0" },
  featuredTrack: null,
  topArtistsInterval: "This week",
}
const LISTS = ["recent_tracks", "top_artists", "top_albums", "top_tracks"]
const STYLES = ["default", "terminal"]

function draw(name: string, sections: string[], style: string, options: object = {}, data = EMPTY) {
  const plugin = PluginManager.getInstance().get(name)!
  const config = { enabled: true, sections, username: "someone", style, size: "half", ...options } as never
  return {
    html: renderToStaticMarkup(plugin.render(config, data as never)),
    height: plugin.calculateHeight(config, data as never, "half"),
  }
}

describe.each(STYLES)("an empty section (%s)", (style) => {
  it.each(LISTS)("%s says that there is nothing, under its title", (section) => {
    const { html, height } = draw("listenbrainz", [section], style)

    expect(html).toContain(section === "recent_tracks" ? "No listens yet" : "No stats for this period")
    expect(html).toContain(`listenbrainz-${section.replace("_", "-")}`)
    expect(height).toBeGreaterThan(0)
  })

  it.each(["grid", "list"])("says it in the %s display style too", (display) => {
    expect(draw("listenbrainz", ["top_albums"], style, { top_albums_style: display }).html).toContain("No stats")
  })

  it("leaves out the number of artists it does not know, instead of drawing 0", () => {
    const { html } = draw("listenbrainz", ["statistics"], style)

    expect(html).toMatch(/listens/i)
    expect(html).toMatch(/loved/i)
    expect(html).not.toMatch(/>\s*artists/i)
  })

  it("draws nothing on Last.fm", () => {
    expect(draw("lastfm", LISTS, style).html).not.toContain("section")
  })
})

it("draws one to three items in the grid style, which only has rows of four", () => {
  const data = { ...EMPTY, topAlbums: [{ album: "The only album", artist: "A", plays: "3", image: null }] }
  const { html } = draw("listenbrainz", ["top_albums"], "default", { top_albums_style: "grid" }, data)

  expect(html).toContain("The only album")
})
