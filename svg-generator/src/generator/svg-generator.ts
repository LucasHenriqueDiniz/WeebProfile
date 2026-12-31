/**
 * Main SVG generator
 *
 * Coordinates complete SVG generation:
 * 1. Renders React components
 * 2. Calculates height by summing each plugin's calculateHeight()
 * 3. Loads CSS
 * 4. Creates SVG container with calculated height
 * 5. Returns final SVG
 *
 * IMPORTANT: This module is server-only and uses renderToString from react-dom/server.
 * No browser/Playwright is required - height is computed statically per plugin,
 * which keeps this package deployable as a Cloudflare Worker.
 */

import { log } from "../utils/log.js"
import { PluginManager } from "@weeb/weeb-plugins/plugins"
import { TERMINAL_HEADER_HEIGHT } from "@weeb/weeb-plugins/templates"
import type { SvgConfig, SvgGenerationResult } from "../types/index.js"
import { loadCss } from "./css-loader.js"
import { renderPlugins } from "../renderer/react-renderer.js"
import { PLUGIN_ERROR_HEIGHT } from "../components/PluginError.js"
import { createSvgContainer } from "../renderer/template-renderer.js"
import { renderSvgMarkup } from "../renderer/svg-markup.js"
import { renderTiles } from "./tiles.js"
import { drawingCard } from "./drawing-card.js"
import { drawingFile } from "./drawing-file.js"

/**
 * Generates SVG from configuration
 *
 * @param config - SVG configuration
 * @returns SVG string and dimensions
 */
export async function generateSvg(config: SvgConfig): Promise<SvgGenerationResult> {
  const width = config.size === "half" ? 415 : 830

  // 1. Render plugins (do this once only)
  const {
    element: pluginsContent,
    pluginsConfig,
    pluginsData,
    pluginsErrors,
    animationStep,
  } = await renderPlugins(config)

  // 2. Calculate height by summing each enabled plugin's calculateHeight(), plus the
  // error box of each plugin that failed: calculateTotalHeight skips a plugin with no
  // data, which drew its PluginError in 0px.
  const pluginsHeight = PluginManager.getInstance().calculateTotalHeight(pluginsConfig, pluginsData, config.size)
  const errorsHeight = Object.keys(pluginsErrors).length * PLUGIN_ERROR_HEIGHT
  // calculateTotalHeight adds its 24px safety pad only when something rendered.
  const contentHeight = pluginsHeight + errorsHeight + (pluginsHeight === 0 && errorsHeight > 0 ? 24 : 0)
  // The terminal header is drawn once, above every plugin, and no plugin counts it.
  // Without it a terminal card with the header on lost its last 8px (32 minus the pad).
  const showsTerminalHeader = config.style === "terminal" && !config.hideTerminalHeader
  const height = contentHeight + (showsTerminalHeader && contentHeight > 0 ? TERMINAL_HEADER_HEIGHT : 0)

  log.debug("height_calculated", { height })

  // 3. Load CSS
  const cssDefs = await loadCss(config)

  // 4. Create SVG container
  const svgElement = createSvgContainer({
    width,
    height,
    size: config.size,
    style: config.style,
    cssDefs,
    children: pluginsContent,
    terminalTheme: config.terminalTheme,
    defaultTheme: config.defaultTheme,
    hideTerminalHeader: config.hideTerminalHeader,
    fontFamily: config.fontFamily,
    terminalHeaderText: config.terminalHeaderText,
    hideTerminalEmojis: config.hideTerminalEmojis,
    colorMode: config.colorMode,
    customThemeColors: config.customThemeColors,
    animations: animationStep !== undefined ? { step: animationStep } : undefined,
  })

  // 5. Render to string. A card made only of drawings is their own file instead, which is
  // the same picture without the card's stylesheet.
  const drawings = drawingCard(config, height, pluginsConfig, pluginsData, pluginsErrors)
  const svg = drawings ? await drawingFile(drawings.drawings, config) : renderSvgMarkup(svgElement)

  const result: any = {
    svg,
    height,
    width,
  }

  // 6. Tiles, when asked for. A failure leaves them out rather than failing the card:
  // without `tiles` in the answer the dashboard keeps the ones it already has.
  if (config.tiles) {
    try {
      result.tiles = await renderTiles(config, pluginsConfig, pluginsData, pluginsErrors, cssDefs)
    } catch (error) {
      log.error("tiles.render_failed", { reason: error instanceof Error ? error.message : String(error) })
    }
    // The same for the phone version: without `narrow` the stored one is kept, null takes it out.
    try {
      const phone = drawings?.phone()
      result.narrow = phone ? await drawingFile(phone, config) : null
    } catch (error) {
      log.error("narrow.render_failed", { reason: error instanceof Error ? error.message : String(error) })
    }
  }

  // Add debug info internally (will be used by server)
  result._debug = {
    pluginsData,
    pluginsErrors: Object.fromEntries(
      Object.entries(pluginsErrors).map(([key, error]) => [key, error.message || String(error)])
    ),
  }

  return result
}
