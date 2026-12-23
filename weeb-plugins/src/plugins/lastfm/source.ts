/**
 * What differs between the services drawn with the components of this folder. ListenBrainz
 * (plugins/listenbrainz) hands them its own data in the LastFmData shape.
 */

import type { LastFmData } from "./types"

type StatisticKey = keyof LastFmData["statistics"]

export interface MusicSource {
  /** The plugin's id: the program in the terminal command and the prefix of the section ids. */
  plugin: string
  /** The totals of the statistics section, in order, each under the service's own word for it. */
  totals: Array<{ title: string; key: StatisticKey }>
  /** What a section says when the service has nothing for it. Without this it draws nothing. */
  emptyText?: { recent: string; top: string }
}

export const LASTFM_SOURCE: MusicSource = {
  plugin: "lastfm",
  totals: [
    { title: "Scrobbles", key: "totalScrobbles" },
    { title: "Artists", key: "totalArtists" },
  ],
}

/** A total the service could not give is left out, never drawn as 0. */
export function shownTotals(source: MusicSource, statistics?: LastFmData["statistics"]): MusicSource["totals"] {
  return source.totals.filter(({ key }) => !statistics || statistics[key] !== undefined)
}
