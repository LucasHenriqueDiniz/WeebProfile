import type { DrawingValues } from "@weeb/weeb-plugins/custom"
import { flattenSectionConfigs } from "@weeb/weeb-plugins/plugins/flatten-config"

/**
 * What a plugin's drawing can write, filled with its mock data as the preview reads it. The
 * pictures are https addresses, or embedded ones for a card shown as an image (`embedded`).
 */
export async function readSampleValues(
  plugin: string,
  config: object,
  { embedded = false } = {}
): Promise<DrawingValues> {
  // The code of every plugin weighs more than the editor: it is not waited for
  const { PluginManager } = await import("@weeb/weeb-plugins/plugins/manager")
  const found = PluginManager.getInstance().get(plugin)
  if (!found?.custom) return {}
  const full = { ...flattenSectionConfigs(plugin, config), enabled: true, sections: [] }
  return found.custom.values(full, await found.fetchData(full, true, undefined, !embedded))
}
