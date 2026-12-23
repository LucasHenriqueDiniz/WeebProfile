import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { PluginManager } from "../manager"

/** An album without its artist can be anyone's: "Greatest Hits". */

it.each([
  ["lastfm", "top_albums"],
  ["lastfm", "top_tracks"],
  ["listenbrainz", "top_albums"],
  ["listenbrainz", "top_tracks"],
])("%s: %s as a list says who the artist is", (name, section) => {
  const plugin = PluginManager.getInstance().get(name)!
  const item = { album: "Greatest Hits", track: "Under Pressure", artist: "Queen", plays: "12", image: null }
  const data = { topAlbums: [item], topTracks: [item], topArtistsInterval: "This week" }
  const config = { enabled: true, sections: [section], username: "someone", style: "default", size: "half" }
  const html = renderToStaticMarkup(
    plugin.render({ ...config, [`${section}_style`]: "list" } as never, data as never) as never
  )
  expect(html).toContain("Queen")
})
