/**
 * League of Legends plugin
 *
 * Shows a player's rank, champions and recent games, read from the Riot API with the
 * application's own key, with the art of Data Dragon.
 */

import React from "react"
import type { PluginConfig, PluginData } from "../../types/index"
import type { EssentialPluginConfig } from "../shared/types/base"
import type { Plugin } from "../shared/types/plugin"
import { RenderLeagueOfLegends } from "./components/RenderLeagueOfLegends"
import { sectionHeight } from "./layout"
import { SECTION_IDS, resolveOptions, type SectionId, type Size } from "./options"
import { sectionBody } from "./sections"
import { fetchLeagueOfLegendsData } from "./services/fetchData"
import { LEAGUE_OF_LEGENDS_CSS } from "./styles"
import type { LeagueOfLegendsConfig, LeagueOfLegendsData } from "./types"

export const leagueOfLegendsPlugin: Plugin<PluginConfig & LeagueOfLegendsConfig, PluginData & LeagueOfLegendsData> = {
  name: "league_of_legends",
  // No user secret: a Riot ID is public, and the API key belongs to the application
  // (RIOT_API_KEY, see app-credentials.ts).
  essentialConfigKeys: [],
  config: {
    enabled: false,
    sections: [],
  } as PluginConfig & LeagueOfLegendsConfig,

  fetchData: async (config, dev = false, essentialConfig?: EssentialPluginConfig, previewMode = false) =>
    (await fetchLeagueOfLegendsData(config, dev, essentialConfig, previewMode)) as PluginData & LeagueOfLegendsData,

  render: (config, data) => {
    const size = ((config as any).size || "half") as Size
    return <RenderLeagueOfLegends config={config} data={data as LeagueOfLegendsData} size={size} />
  },

  calculateHeight: (config, data, size = "half") => {
    const options = resolveOptions(config)
    let height = 0
    for (const id of config.sections ?? []) {
      if (!(SECTION_IDS as readonly string[]).includes(id)) continue
      const body = sectionBody(id as SectionId, data as LeagueOfLegendsData, options, size)
      if (body !== null) height += sectionHeight(options.style, options.hideTitle(id as SectionId), body)
    }
    return height
  },

  styles: LEAGUE_OF_LEGENDS_CSS,
}

export default leagueOfLegendsPlugin
