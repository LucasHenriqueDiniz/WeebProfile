/**
 * A card's saved config as a plugin reads it, for the generator and the dashboard's
 * preview: every section option moved to the root.
 */

import { PLUGINS_METADATA } from "./metadata"

type Config = Record<string, unknown>

const isEmpty = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === "string" && value.trim() === "")

/**
 * An empty section value never takes the place of a filled one: the form saves "" for a
 * field left alone. And an account field (`requiredFields`: a username, a Riot ID) that
 * is filled always wins, though a section may declare the same key.
 */
export function flattenSectionConfigs(pluginName: string, pluginConfig: any): any {
  if (!pluginConfig?.sectionConfigs) return pluginConfig

  const { sectionConfigs, fields, ...rest } = pluginConfig as Config
  const flattened: Config = { ...rest }
  const metadata = (PLUGINS_METADATA as Record<string, { requiredFields?: readonly string[] }>)[pluginName]
  const account = new Set(metadata?.requiredFields ?? [])

  for (const layer of [...Object.values(sectionConfigs ?? {}), fields]) {
    if (!layer || typeof layer !== "object") continue
    for (const [key, value] of Object.entries(layer)) {
      const kept = !isEmpty(flattened[key]) && (isEmpty(value) || (account.has(key) && !isEmpty(rest[key])))
      if (!kept) flattened[key] = value
    }
  }
  return flattened
}
