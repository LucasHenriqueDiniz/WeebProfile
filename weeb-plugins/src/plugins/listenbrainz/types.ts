/**
 * ListenBrainz plugin types. The data is the Last.fm plugin's LastFmData: both plugins draw
 * with the same components.
 */

import type { BasePluginConfig, NonEssentialPluginConfig } from "../shared/types/base"

/**
 * The periods the statistics accept, with the words the card uses for them. `week`, `month`,
 * `quarter`, `half_yearly` and `year` are the last calendar period that ended, not the last
 * 7, 30 or 365 days: in March, `month` is February and `year` is last year, January to
 * December. The `this_*` ones are the period still running.
 * https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html
 */
export const PERIOD_LABELS = {
  all_time: "All time",
  this_week: "This week",
  this_month: "This month",
  this_year: "This year",
  week: "Previous week",
  month: "Previous month",
  quarter: "Previous quarter",
  half_yearly: "Previous half-year",
  year: "Previous year",
} as const

export type ListenBrainzPeriod = keyof typeof PERIOD_LABELS

type DisplayStyle = "grid" | "list" | "default"

export interface ListenBrainzNonEssentialConfig extends NonEssentialPluginConfig {
  recent_tracks_title?: string
  recent_tracks_hide_title?: boolean
  recent_tracks_max?: number
  statistics_title?: string
  statistics_hide_title?: boolean
  statistics_hide_featured_track?: boolean
  top_artists_title?: string
  top_artists_hide_title?: boolean
  top_artists_max?: number
  top_artists_style?: DisplayStyle
  top_artists_period?: ListenBrainzPeriod
  top_albums_title?: string
  top_albums_hide_title?: boolean
  top_albums_max?: number
  top_albums_style?: DisplayStyle
  top_albums_period?: ListenBrainzPeriod
  top_tracks_title?: string
  top_tracks_hide_title?: boolean
  top_tracks_max?: number
  top_tracks_style?: DisplayStyle
  top_tracks_period?: ListenBrainzPeriod
}

export interface ListenBrainzConfig extends BasePluginConfig {
  /** Public, and the only thing the card needs. */
  username?: string
  nonEssential?: ListenBrainzNonEssentialConfig
  [key: string]: unknown
}
