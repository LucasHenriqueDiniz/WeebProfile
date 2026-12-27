/**
 * Beach scene: the user's name, GitHub year, projects and languages drawn as one picture
 * instead of a stack of stat blocks. It draws the same in both styles and ignores the
 * card's theme, because its colours are the hours of the day (palette.ts).
 */

import React from "react"
import type { PluginData } from "../../types/index"
import type { Plugin } from "../shared/types/plugin"
import { SceneCard, sceneCardHeight, sceneTiles } from "./pieces"
import { fetchSceneData } from "./services/fetchData"
import type { SceneConfig, SceneData } from "./types"

export const scenePlugin: Plugin<SceneConfig, PluginData & SceneData> = {
  name: "scene",
  essentialConfigKeys: ["pat"],
  config: { enabled: false, sections: [] } as SceneConfig,
  fetchData: async (config, dev = false, essentialConfig, previewMode = false) =>
    (await fetchSceneData(config, dev, essentialConfig, previewMode)) as PluginData & SceneData,
  render: (config, data) => <SceneCard config={config} data={data} size={config.size === "full" ? "full" : "half"} />,
  tiles: sceneTiles,
  calculateHeight: sceneCardHeight,
}

export default scenePlugin
