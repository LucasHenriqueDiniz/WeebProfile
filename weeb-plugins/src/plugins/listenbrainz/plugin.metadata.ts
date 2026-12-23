/**
 * ListenBrainz Plugin Metadata
 *
 * This file defines all sections, configurations and options for the ListenBrainz plugin.
 * It's used to automatically generate the centralized metadata.ts.
 *
 * DO NOT edit metadata.ts manually - it's automatically generated from this file.
 */

import { PERIOD_LABELS } from "./types"

const PERIOD_OPTIONS = Object.entries(PERIOD_LABELS).map(([value, label]) => ({ value, label }))
const PERIOD_TOOLTIP =
  "ListenBrainz counts calendar periods. 'Previous' is the last one that ended: in March, the previous month is February and the previous year is January to December. 'This' is the one still running."

const STYLE_OPTIONS = [
  { value: "default", label: "Default (first one large)" },
  { value: "grid", label: "Grid" },
  { value: "list", label: "List" },
]
const STYLE_TOOLTIP =
  "Default shows the first one large and the others small, Grid shows them all the same size in whole rows of four, and List shows one per line."

export const listenbrainzPluginMetadata = {
  displayName: "ListenBrainz",
  description: "Show what you listen to, from ListenBrainz. Free, with no key to create",
  category: "music" as const,
  icon: "Headphones",
  // Every profile is public. The username goes in the card and is not a secret, so it stays
  // out of the keys, unlike Last.fm's.
  requiredFields: ["username"],
  essentialConfigKeys: [],
  essentialConfigKeysMetadata: [],
  sections: [
    {
      id: "recent_tracks",
      name: "Recent Tracks",
      description: "The last tracks you listened to, and the one playing now",
      configOptions: [
        {
          key: "recent_tracks_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "recent_tracks_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Recent Music Tracks",
        },
        {
          key: "recent_tracks_max",
          label: "Maximum tracks",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 tracks",
        },
      ],
    },
    {
      id: "statistics",
      name: "Statistics",
      description: "Total listens, artists and loved tracks, and your most played track",
      configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "statistics_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Music Statistics",
        },
        {
          key: "statistics_hide_featured_track",
          label: "Hide most played track",
          type: "boolean" as const,
          defaultValue: false,
        },
      ],
    },
    {
      id: "top_artists",
      name: "Top Artists",
      description: "Your most played artists, each with the cover of the album you play most",
      configOptions: [
        {
          key: "top_artists_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "top_artists_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Top Music Artists",
        },
        {
          key: "top_artists_max",
          label: "Maximum artists",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 artists",
        },
        {
          key: "top_artists_style",
          label: "Display style",
          type: "select" as const,
          defaultValue: "default",
          options: STYLE_OPTIONS,
          tooltip: STYLE_TOOLTIP,
        },
        {
          key: "top_artists_period",
          label: "Period",
          type: "select" as const,
          defaultValue: "all_time",
          options: PERIOD_OPTIONS,
          tooltip: PERIOD_TOOLTIP,
        },
      ],
    },
    {
      id: "top_albums",
      name: "Top Albums",
      description: "Your most played albums",
      configOptions: [
        {
          key: "top_albums_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "top_albums_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Top Albums",
        },
        {
          key: "top_albums_max",
          label: "Maximum albums",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 albums",
        },
        {
          key: "top_albums_style",
          label: "Display style",
          type: "select" as const,
          defaultValue: "default",
          options: STYLE_OPTIONS,
          tooltip: STYLE_TOOLTIP,
        },
        {
          key: "top_albums_period",
          label: "Period",
          type: "select" as const,
          defaultValue: "all_time",
          options: PERIOD_OPTIONS,
          tooltip: PERIOD_TOOLTIP,
        },
      ],
    },
    {
      id: "top_tracks",
      name: "Top Tracks",
      description: "Your most played tracks",
      configOptions: [
        {
          key: "top_tracks_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "top_tracks_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Top Music Tracks",
        },
        {
          key: "top_tracks_max",
          label: "Maximum tracks",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 tracks",
        },
        {
          key: "top_tracks_style",
          label: "Display style",
          type: "select" as const,
          defaultValue: "default",
          options: STYLE_OPTIONS,
          tooltip: STYLE_TOOLTIP,
        },
        {
          key: "top_tracks_period",
          label: "Period",
          type: "select" as const,
          defaultValue: "all_time",
          options: PERIOD_OPTIONS,
          tooltip: PERIOD_TOOLTIP,
        },
      ],
    },
  ],
  exampleConfig: {
    enabled: true,
    username: "example",
    sections: ["recent_tracks", "top_artists"],
  },
}
