/**
 * __TITLE__ Plugin V2
 *
 * Plugin to display __TITLE__ data
 */

import React from "react"
import type { Plugin } from "../shared/types/plugin"
import type { PluginData } from "../../types/index"
import type { __PASCAL__Config, __PASCAL__Data } from "./types"
import { Render__PASCAL__ } from "./components/Render__PASCAL__"
import { fetch__PASCAL__Data } from "./services/fetchData"

/**
 * __TITLE__ Plugin
 *
 * Required essential configurations: ['apiKey'] (or ['token'], etc)
 * Adjust essentialConfigKeys as needed
 */
export const __CAMEL__Plugin: Plugin<__PASCAL__Config, PluginData & __PASCAL__Data> = {
  name: "__NAME__",

  // List of essential configuration keys that this plugin requires
  // Example: ['apiKey'] for LastFM, ['token'] for GitHub, etc
  essentialConfigKeys: ["apiKey"], // Adjust as needed

  // Default plugin configuration
  config: {
    enabled: false,
    sections: [],
    // Add default values for nonEssential here if needed
    // nonEssential: {
    //   max_items: 10,
    //   show_title: true,
    // },
  } as __PASCAL__Config,

  /**
   * Fetches plugin data
   */
  fetchData: async (config: __PASCAL__Config, dev = false, essentialConfig) => {
    return (await fetch__PASCAL__Data(config, dev, essentialConfig)) as PluginData & __PASCAL__Data
  },

  /**
   * Renders the plugin
   */
  render: (config: __PASCAL__Config, data: PluginData & __PASCAL__Data) => {
    // Extract style and size from config (comes from SvgConfig)
    const style = ((config as any).style || "default") as "default" | "terminal"
    const size = ((config as any).size || "half") as "half" | "full"

    return <Render__PASCAL__ config={config} data={data as __PASCAL__Data} style={style} size={size} />
  },

  /**
   * Height of the rendered card, summed per enabled section. The generator has no
   * browser, so this is the only source of the SVG height. Replace the placeholder
   * with the real per-section heights and measure them with
   * `pnpm --filter @weeb/svg-generator audit:heights -- --plugin=__NAME__ --variants --engine=all`.
   */
  calculateHeight: (_config, _data, _size) => {
    return 0
  },
}

export default __CAMEL__Plugin
