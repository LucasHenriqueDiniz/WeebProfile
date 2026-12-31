/** A plugin's part of a request, in the shape the plugins read it. */

import type { EssentialConfigs } from "../db/essential-configs.js"
import { log } from "../utils/log.js"

/** `sectionConfigs.exercises.exercises_max` becomes `exercises_max`, and `fields` go to the root too. */
export function flattenSectionConfigs(pluginConfig: any): any {
  if (!pluginConfig?.sectionConfigs) {
    return pluginConfig
  }

  const { sectionConfigs, fields, ...rest } = pluginConfig
  const flattened: any = { ...rest }

  if (sectionConfigs && typeof sectionConfigs === "object") {
    Object.values(sectionConfigs).forEach((sectionConfig: any) => {
      if (sectionConfig && typeof sectionConfig === "object") {
        Object.assign(flattened, sectionConfig)
      }
    })
  }

  if (fields && typeof fields === "object") {
    Object.assign(flattened, fields)
  }

  return flattened
}

// getUserEssentialConfigs lowercases the keys, and the plugins expect camelCase
const CAMEL_KEYS: Record<string, string> = {
  apikey: "apiKey",
  steamid: "steamId",
  username: "username",
  pat: "pat",
}

/** The secrets of one plugin, as its fetchData takes them. */
export function essentialConfigFor(name: string, essentialConfigs: EssentialConfigs, pluginConfig: any): any {
  const stored = essentialConfigs[name.toLowerCase()]
  log.debug("render_essential_config_lowercase", { plugin: name, keys: stored ? Object.keys(stored) : [] })

  const essentialConfig: any = {}
  if (stored) {
    Object.entries(stored).forEach(([key, value]) => {
      essentialConfig[CAMEL_KEYS[key.toLowerCase()] || key] = value
    })
  }

  // CRITICAL: Some plugins (ex: LastFM) may have username in plugin_config (reusable)
  // but they also need it in essentialConfig. If not in essentialConfig, get from pluginConfig
  if (name.toLowerCase() === "lastfm" && !essentialConfig.username && pluginConfig.username) {
    essentialConfig.username = pluginConfig.username
    log.debug("render_username_present", { plugin: name, present: Boolean(pluginConfig.username) })
  }

  log.debug("render_essential_config_camel", { plugin: name, keys: Object.keys(essentialConfig) })
  return essentialConfig
}
