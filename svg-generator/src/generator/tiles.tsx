/**
 * Tiles: each item of a card as an SVG of its own (Plugin.tiles in weeb-plugins).
 *
 * A README shows a card as one <img>, and an image holds one link. A README that wants
 * one click per site lays tiles side by side, each inside its own <a href>. They are
 * drawn here from the data the card was drawn from, so no plugin fetches twice.
 */

import React from "react"
import { PluginManager } from "@weeb/weeb-plugins/plugins"
import { animationTileStyle, animationTimeline } from "@weeb/weeb-plugins/templates"
import type { SvgConfig, SvgTile } from "../types/index.js"
import { createSvgContainer } from "../renderer/template-renderer.js"
import { renderSvgMarkup } from "../renderer/svg-markup.js"
import { drawingFile, phoneFile } from "./drawing-file.js"

/**
 * The terminal style paints its background on the whole container and rounds its
 * corners. A tile paints its own background inside the SVG (a website tile leaves a
 * transparent margin, which is the gap between tiles in the README; a link badge has
 * corners of its own), so the container is transparent and square.
 */
const TILE_CSS = "#svg-main .terminal-container{background-color:transparent !important;border-radius:0 !important}"

export async function renderTiles(
  config: SvgConfig,
  pluginsConfig: Record<string, any>,
  pluginsData: Record<string, any>,
  pluginsErrors: Record<string, Error>,
  cssDefs: React.ReactElement
): Promise<SvgTile[]> {
  const manager = PluginManager.getInstance()
  const order = config.pluginsOrder && config.pluginsOrder.length > 0 ? config.pluginsOrder : Object.keys(pluginsConfig)
  const tiles: SvgTile[] = []

  for (const name of order) {
    const pluginConfig = pluginsConfig[name]
    const data = pluginsData[name]
    // A plugin that failed draws a PluginError on the card, which then is not published.
    if (!pluginConfig?.enabled || !data || pluginsErrors[name]) continue
    const plugin = manager.get(name)
    if (!plugin?.tiles) continue

    const pluginTiles = plugin.tiles(pluginConfig, data)
    // With animations on, the row comes in one tile after the other, spaced like the
    // sections of a card so the last one still ends within the budget.
    const step = config.animations === true ? animationTimeline(config.style, [pluginTiles.length]).step : null

    for (const [index, tile] of pluginTiles.entries()) {
      // A drawing is an SVG already: it goes into a file of its own, without the card's styles
      if (tile.layout === "drawing") {
        const { width, height } = tile.drawing
        const svg = await drawingFile([tile.drawing], config)
        const narrow = await phoneFile(() => (tile.narrow ? [tile.narrow()] : null), config)
        const variants = narrow === null ? {} : { variants: { narrow } }
        tiles.push({ href: tile.href, title: tile.title, svg, width, height, layout: tile.layout, ...variants })
        continue
      }
      const svg = renderSvgMarkup(
        createSvgContainer({
          width: tile.width,
          height: tile.height,
          size: config.size,
          style: config.style,
          cssDefs: (
            <>
              {cssDefs}
              <style>{TILE_CSS}</style>
            </>
          ),
          children:
            step === null ? (
              tile.element
            ) : (
              <div className="weeb-tile" style={animationTileStyle(index, step)}>
                {tile.element}
              </div>
            ),
          ...(step === null ? {} : { animations: { step } }),
          terminalTheme: config.terminalTheme,
          defaultTheme: config.defaultTheme,
          // A window frame on each tile would repeat the same title bar across the row.
          hideTerminalHeader: true,
          fontFamily: config.fontFamily,
          hideTerminalEmojis: config.hideTerminalEmojis,
          colorMode: config.colorMode,
          customThemeColors: config.customThemeColors,
        })
      )
      tiles.push({
        href: tile.href,
        title: tile.title,
        svg,
        width: tile.width,
        height: tile.height,
        layout: tile.layout ?? "grid",
      })
    }
  }

  return tiles
}
