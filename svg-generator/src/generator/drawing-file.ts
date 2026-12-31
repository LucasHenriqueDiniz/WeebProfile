/**
 * Drawings as an SVG of their own: no foreignObject and none of the card's stylesheet, only
 * what the drawings read. A README with many of them stays light.
 */

import { type CustomDrawing, DrawingError, TERMINAL_COLORS } from "@weeb/weeb-plugins/custom"
import { getFontCss } from "@weeb/weeb-plugins/styles/server"
import {
  buildAutoThemeCss,
  buildDarkPageCss,
  getDefaultThemeVariables,
  getTerminalThemeVariables,
  isAutoColorMode,
  themeDeclarations,
} from "@weeb/weeb-plugins/themes/theme-utils"
import { stripInvalidXmlChars } from "../renderer/svg-markup.js"
import type { SvgConfig } from "../types/index.js"
import { log } from "../utils/log.js"
import { escapeStyleText } from "./style-text.js"

/** What the card's container hands on to a drawing: its font and how its text is smoothed. */
const INHERITED = [
  "font-family: Poppins, sans-serif",
  "-webkit-font-smoothing: antialiased",
  "-moz-osx-font-smoothing: grayscale",
]

/**
 * The theme's colors as the card has them: the same palettes, the same switch for a dark page
 * and for the auto mode (PluginStyles), and in a terminal card the names a drawing reads
 * pointed at the terminal's colors (CustomSection).
 */
function themeCss(config: SvgConfig): string {
  const terminal = config.style === "terminal"
  const theme = (terminal ? config.terminalTheme : config.defaultTheme) || "default"
  const colors = config.customThemeColors
  const mapping = terminal ? `\n:root { ${themeDeclarations({ ...TERMINAL_COLORS })} }` : ""
  if (isAutoColorMode(config.colorMode)) return buildAutoThemeCss(":root", config.style, theme, colors) + mapping

  if (terminal) return `:root { ${themeDeclarations({ ...getTerminalThemeVariables(theme) })} }${mapping}`
  // The card's cascade: the accent reaches the whole card (css-loader), the container's own
  // variables go over it (PluginStyles)
  const accent = config.primaryColor
  const merged = {
    ...colors,
    ...(accent && !colors?.["--default-color-highlight"] ? { "--default-color-highlight": accent } : {}),
  }
  const variables = {
    ...getDefaultThemeVariables(theme, merged, accent),
    ...getDefaultThemeVariables(theme, colors),
  }
  return `:root { ${themeDeclarations({ ...variables })} }\n${buildDarkPageCss(":root", theme)}`
}

/** One drawing, or several one over the other, as a file. */
export async function drawingFile(drawings: CustomDrawing[], config: SvgConfig): Promise<string> {
  const width = Math.max(...drawings.map((drawing) => drawing.width))
  const height = drawings.reduce((sum, drawing) => sum + drawing.height, 0)
  const weights = [...new Set(drawings.flatMap((drawing) => drawing.weights))].sort((a, b) => a - b)
  const fonts = weights.length ? await getFontCss(weights.map((weight) => `poppins-${weight}`)) : ""
  const themed = drawings.some((drawing) => drawing.usesTheme)
  const style = [...INHERITED]
  if (themed && config.style === "terminal") {
    style.push("color: var(--terminal-color-default)", "font-variant-ligatures: none")
  }
  const sheets = [fonts, themed ? escapeStyleText(themeCss(config)) : ""]
    .filter(Boolean)
    .map((css) => `<style>${css}</style>`)

  let y = 0
  // Each in a box of its own, which cuts what a filter would paint over the next one
  const body =
    drawings.length === 1
      ? drawings[0]!.svg
      : drawings
          .map((drawing) => {
            const boxed = `<svg y="${y}" width="${drawing.width}" height="${drawing.height}">${drawing.svg}</svg>`
            y += drawing.height
            return boxed
          })
          .join("")

  return stripInvalidXmlChars(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="${style.join("; ")}">${sheets.join("")}${body}</svg>`
  )
}

/**
 * What a phone is shown, as a file, or null when there is none. One that cannot be drawn with
 * today's settings and data is none: the phone gets what a computer does, not a picture of
 * some other day, and the card is not lost for it.
 */
export async function phoneFile(draw: () => CustomDrawing[] | null, config: SvgConfig): Promise<string | null> {
  let drawings: CustomDrawing[] | null
  try {
    drawings = draw()
  } catch (error) {
    if (!(error instanceof DrawingError)) throw error
    log.warn("narrow.render_failed", { reason: error.message })
    return null
  }
  return drawings && drawingFile(drawings, config)
}
