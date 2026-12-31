/**
 * A card made only of the "Custom" section of its plugins. It needs none of the card's markup
 * and styles: it is its drawings, one over the other.
 */

import { PluginManager } from "@weeb/weeb-plugins/plugins"
import { CUSTOM_SECTION, type CustomDrawing, customDrawing, drawingGap, phoneDrawing } from "@weeb/weeb-plugins/custom"
import type { SvgConfig } from "../types/index.js"

type Source = Parameters<typeof customDrawing>[1]

interface Section {
  plugin: string
  source: Source
  config: Record<string, any>
  data: any
}

/** The drawings of the card in its order, or null when the card is not made only of them. */
function sectionsOf(
  config: SvgConfig,
  pluginsConfig: Record<string, any>,
  pluginsData: Record<string, any>
): Section[] | null {
  if (drawingGap(Object.values(config.plugins)) !== 0) return null
  const manager = PluginManager.getInstance()
  const order = config.pluginsOrder && config.pluginsOrder.length > 0 ? config.pluginsOrder : Object.keys(pluginsConfig)
  const sections: Section[] = []

  for (const plugin of new Set(order)) {
    const pluginConfig = pluginsConfig[plugin]
    const data = pluginsData[plugin]
    if (!pluginConfig?.enabled || !data) continue
    const source = manager.get(plugin)?.custom as Source | undefined
    for (const section of (pluginConfig.sections ?? []) as string[]) {
      if (section !== CUSTOM_SECTION || !source) return null
      sections.push({ plugin, source, config: pluginConfig, data })
    }
  }
  return sections
}

/** Whether the card's own look lets it be a file of drawings: no other style, CSS of the person's or animations. */
const isPlain = (config: SvgConfig): boolean =>
  config.style === "default" && !config.customCss && config.animations !== true

/** Whether the card may be drawn for a phone too, as far as is known before anything is fetched. */
export const mayHavePhoneVersion = (config: SvgConfig): boolean =>
  config.tiles === true && config.size === "full" && isPlain(config) && drawingGap(Object.values(config.plugins)) === 0

export interface DrawingCard {
  drawings: CustomDrawing[]
  /** What a phone is shown instead, or null when none of its drawings has a narrower one. */
  phone: () => CustomDrawing[] | null
}

/**
 * The card as drawings only, or null when it stays a card: another style, CSS of the person's
 * own, the card's animations, a plugin that failed or any section that is not a drawing.
 */
export function drawingCard(
  config: SvgConfig,
  height: number,
  pluginsConfig: Record<string, any>,
  pluginsData: Record<string, any>,
  pluginsErrors: Record<string, Error>
): DrawingCard | null {
  if (!isPlain(config) || Object.keys(pluginsErrors).length > 0) return null
  const sections = sectionsOf(config, pluginsConfig, pluginsData)
  if (!sections?.length) return null
  // Drawn already, by the card: each is kept with its data
  const drawings = sections.map(({ plugin, source, config, data }) => customDrawing(plugin, source, config, data))
  // A card that would be another size is left as it is
  if (drawings.reduce((sum, drawing) => sum + drawing.height, 0) !== height) return null

  const phone = () => {
    if (config.size !== "full") return null
    const versions = sections.map((section) => ({
      ...section,
      ...phoneDrawing(section.config, section.source.designs),
    }))
    if (!versions.some((version) => version.narrower)) return null
    return versions.map(({ plugin, source, options, data }) =>
      customDrawing(plugin, source, { ...options, size: "half" }, data)
    )
  }
  return { drawings, phone }
}
