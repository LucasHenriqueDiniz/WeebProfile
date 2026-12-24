/**
 * ListenBrainz: what a person listens to, from the free and open service of MetaBrainz. The
 * data, the sections and their options are the ones of the Last.fm plugin, so it is drawn and
 * measured by the code of that one.
 */

import React from "react"
import { calculateMusicHeight } from "../lastfm/calculate-height"
import { RenderLastFm } from "../lastfm/components/RenderLastFm"
import type { MusicSource } from "../lastfm/source"
import type { LastFmData } from "../lastfm/types"
import type { Plugin } from "../shared/types/plugin"
import type { PluginData } from "../../types/index"
import { fetchListenBrainzData } from "./services/fetchData"
import type { ListenBrainzConfig } from "./types"

const LISTENBRAINZ_SOURCE: MusicSource = {
  plugin: "listenbrainz",
  totals: [
    { title: "Listens", key: "totalScrobbles" },
    { title: "Artists", key: "totalArtists" },
    { title: "Loved", key: "lovedTracks" },
  ],
  // Common here, unlike on Last.fm: ListenBrainz has no statistics for a period without
  // listens, nor for an account in its first hours.
  emptyText: { recent: "No listens yet", top: "No stats for this period" },
}

export const listenbrainzPlugin: Plugin<ListenBrainzConfig, PluginData & LastFmData> = {
  name: "listenbrainz",
  essentialConfigKeys: [],
  config: {
    enabled: false,
    sections: [],
    username: "",
  } as ListenBrainzConfig,
  fetchData: async (config: ListenBrainzConfig, dev = false, _essentialConfig, previewMode = false) => {
    return (await fetchListenBrainzData(config, dev, previewMode)) as PluginData & LastFmData
  },
  render: (config: ListenBrainzConfig, data: PluginData & LastFmData) => {
    const style = ((config as any).style || "default") as "default" | "terminal"
    const size = ((config as any).size || "half") as "half" | "full"
    return <RenderLastFm config={config} data={data} style={style} size={size} source={LISTENBRAINZ_SOURCE} />
  },
  /** `section-heights.test.ts` pins it. */
  calculateHeight: (config, data, size) => {
    return calculateMusicHeight(config, data as LastFmData, size, LISTENBRAINZ_SOURCE)
  },
}

export default listenbrainzPlugin
