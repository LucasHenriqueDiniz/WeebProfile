/**
 * Theme Utilities - Simplified
 *
 * Returns CSS variables based on theme name.
 * All themes are just CSS variable overrides.
 */

import {
  customThemeBase,
  defaultDarkThemes,
  defaultLightThemes,
  defaultThemes,
  fixedDarkPageText,
  lightSurfaceText,
  terminalLightThemes,
  terminalThemes,
  type ThemeVariables,
  type TerminalThemeVariables,
} from "./themes"
import type { DefaultTheme, TerminalTheme } from "./types"

/**
 * Get terminal theme variables
 */
export const getTerminalThemeVariables = (theme: TerminalTheme | string): TerminalThemeVariables => {
  const validTheme = (theme in terminalThemes ? theme : "default") as TerminalTheme
  const selectedTheme = terminalThemes[validTheme]

  // Always return a valid theme - default theme is guaranteed to exist in terminalThemes
  // Using non-null assertion because 'default' theme is always defined in terminalThemes
  return selectedTheme ?? (terminalThemes["default"] as TerminalThemeVariables)
}

// Map theme names (purple -> purple, defaultPurple -> purple, etc)
const DEFAULT_THEME_NAMES: Record<string, string> = {
  default: "default",
  defaultPurple: "purple",
  defaultPink: "pink",
  defaultCyan: "cyan",
  defaultOrange: "orange",
  defaultBlue: "blue",
  defaultGreen: "green",
  defaultRed: "red",
  defaultCustom: "custom",
  purple: "purple",
  pink: "pink",
  cyan: "cyan",
  orange: "orange",
  blue: "blue",
  green: "green",
  red: "red",
  custom: "custom",
}

const resolveDefaultThemeName = (theme: string): string => DEFAULT_THEME_NAMES[theme] || "default"

/**
 * Adds the text colors for a block that paints the theme's surface behind it
 * (`.default-on-surface`, in styles/default/styles.css).
 *
 * The base text of a fixed card, and the text of the light variant of auto, may land on either
 * of GitHub's pages, but the surface drawn with them is opaque and light: there it can be
 * darker. On a dark page a fixed card changes both (`getDarkPageText`). In every other palette
 * the surface goes with the text it already has.
 */
const withSurfaceText = (variables: ThemeVariables, text: Record<string, string> = variables): ThemeVariables => ({
  ...variables,
  "--default-surface-text": text["--default-color-default"]!,
  "--default-surface-muted": text["--default-color-muted"]!,
  "--default-surface-muted-light": text["--default-color-muted-light"]!,
})

/**
 * Get default theme variables
 *
 * @param theme - Theme name (default, purple, pink, cyan, orange, blue, green, red, or custom)
 * @param customColors - Custom CSS variables to override (only used when theme === 'custom')
 * @param primaryColor - Legacy: primary color override (maps to --default-color-highlight)
 */
export const getDefaultThemeVariables = (
  theme: DefaultTheme | string,
  customColors?: Record<string, string>,
  primaryColor?: string
): ThemeVariables => {
  const mappedTheme = resolveDefaultThemeName(theme)

  // Get base theme variables - default theme is guaranteed to exist
  // Using non-null assertion because 'default' theme is always defined in defaultThemes
  const baseTheme =
    mappedTheme === "custom"
      ? customThemeBase
      : (defaultThemes[mappedTheme] ?? (defaultThemes["default"] as ThemeVariables))
  let themeVariables: ThemeVariables = { ...baseTheme }

  // If custom theme, apply custom colors
  if (mappedTheme === "custom" && customColors) {
    // Filter out undefined values from customColors
    const validCustomColors: Record<string, string> = {}
    for (const [key, value] of Object.entries(customColors)) {
      if (value && typeof value === "string") {
        validCustomColors[key] = value
      }
    }
    themeVariables = {
      ...themeVariables,
      ...validCustomColors,
    }
  }

  // Legacy: primaryColor overrides --default-color-highlight
  if (primaryColor && typeof primaryColor === "string") {
    themeVariables["--default-color-highlight"] = primaryColor
  }

  return withSurfaceText(themeVariables, mappedTheme === "custom" ? themeVariables : lightSurfaceText)
}

/**
 * What a fixed card of the default style changes on a dark page: its text, and the surfaces a
 * card draws under it. Left white, a GitHub repository card was a white block on a dark README.
 * Empty for a custom theme: its author picked colors by looking at one palette, and the ones
 * left alone go with those.
 */
export const getDarkPageText = (theme: string): Record<string, string> => {
  const name = resolveDefaultThemeName(theme)
  if (name === "custom") return {}
  const dark = withSurfaceText(defaultDarkThemes[name] ?? (defaultDarkThemes["default"] as ThemeVariables))
  const surfaces = Object.entries(dark).filter(([key]) => /surface|background/.test(key))
  return {
    ...fixedDarkPageText,
    ...Object.fromEntries(surfaces),
    // Stronger than the text on the page itself: these are titles and numbers on their own card.
    "--default-surface-text": "#dfe5ec",
    "--default-surface-muted": "#9aa4af",
    "--default-surface-muted-light": "#8b949e",
  }
}

/**
 * Color mode of a card. "fixed" is one palette for every page: the default style is made to
 * read on light and dark ones, with other grays on the dark one (`getDarkPageText`), and the
 * terminal style is dark. "auto" ships both palettes in
 * one SVG and lets `prefers-color-scheme` pick, which inside an <img> follows the
 * color-scheme of the page that embeds it (GitHub sets `color-scheme: dark` on its dark
 * themes).
 */
export type ColorMode = "fixed" | "auto"
export type ColorVariant = "light" | "dark"

export const isAutoColorMode = (value: unknown): boolean => value === "auto"

/**
 * Theme variables for one variant of a theme.
 *
 * The dark variant of the terminal is exactly what fixed mode draws. The default style has
 * a palette for each variant: its fixed one is a compromise between the two pages.
 *
 * customThemeColors rule: custom colors are the light variant of the custom theme.
 * The dark variant keeps only the custom accent (`--default-color-highlight`), on top
 * of the dark palette -- a custom white surface or dark text would undo the dark mode.
 */
export const getThemeVariantVariables = (
  style: "default" | "terminal",
  theme: string,
  variant: ColorVariant,
  customColors?: Record<string, string>
): Record<string, string> => {
  if (style === "terminal") {
    if (variant === "dark") return getTerminalThemeVariables(theme)
    const name = theme in terminalLightThemes ? theme : "default"
    return { ...(terminalLightThemes[name] ?? (terminalLightThemes["default"] as TerminalThemeVariables)) }
  }

  const name = resolveDefaultThemeName(theme)
  if (variant === "light") {
    if (name === "custom") return getDefaultThemeVariables(theme, customColors)
    const light = defaultLightThemes[name] ?? (defaultLightThemes["default"] as ThemeVariables)
    return withSurfaceText(light, lightSurfaceText)
  }

  const dark: ThemeVariables = {
    ...(defaultDarkThemes[name] ?? (defaultDarkThemes["default"] as ThemeVariables)),
  }
  const customAccent = customColors?.["--default-color-highlight"]
  if (name === "custom" && customAccent) dark["--default-color-highlight"] = customAccent
  return withSurfaceText(dark)
}

// A theme value lands inside a <style> element of an SVG parsed as XML. Colors are
// all it may hold: no "<" or "&" that could open markup, no ";" "{" "}" that could
// close the declaration and start a rule of its own.
const SAFE_CSS_VALUE = /^[#a-zA-Z0-9\s(),.%+-]{1,64}$/

const SAFE_CSS_VARIABLE = /^--[a-z-]{1,40}$/

const isSafeDeclaration = (name: string, value: unknown): value is string =>
  SAFE_CSS_VARIABLE.test(name) && typeof value === "string" && SAFE_CSS_VALUE.test(value)

/** Theme variables as CSS declarations, without what could leave its own. */
export const themeDeclarations = (variables: Record<string, string>, priority = ""): string =>
  Object.entries(variables)
    .filter(([name, value]) => isSafeDeclaration(name, value))
    .map(([name, value]) => `${name}: ${value}${priority};`)
    .join(" ")

/**
 * customThemeColors as they arrive in a request: only `--default-color-*` variables
 * with a plain color value survive. Anything else could break out of the declaration.
 */
export const sanitizeCustomThemeColors = (input: unknown): Record<string, string> | undefined => {
  if (!input || typeof input !== "object" || Array.isArray(input)) return undefined
  const colors: Record<string, string> = {}
  for (const [name, value] of Object.entries(input as Record<string, unknown>)) {
    if (name.startsWith("--default-color-") && isSafeDeclaration(name, value)) colors[name] = value.trim()
  }
  return Object.keys(colors).length > 0 ? colors : undefined
}

/**
 * CSS for an auto color mode card: the light palette as the base, the dark one inside
 * `@media (prefers-color-scheme: dark)`, for both styles. A viewer that ignores the
 * media query gets a light card.
 *
 * The variables have to live in a stylesheet rather than in the container's inline
 * style: an inline declaration beats any rule, media query included.
 */
export const buildAutoThemeCss = (
  selector: string,
  style: "default" | "terminal",
  theme: string,
  customColors?: Record<string, string>
): string => {
  const light = getThemeVariantVariables(style, theme, "light", customColors)
  const dark = getThemeVariantVariables(style, theme, "dark", customColors)
  return (
    `${selector} { ${themeDeclarations(light)} }\n` +
    `@media (prefers-color-scheme: dark) { ${selector} { ${themeDeclarations(dark)} } }`
  )
}

/**
 * CSS for a fixed card of the default style: its text on a dark page. Empty when nothing
 * changes there.
 *
 * The theme's variables stay inline on the container, and only `!important` beats those.
 * `:where` weighs nothing, so an author's custom CSS that sets them still wins.
 */
export const buildDarkPageCss = (selector: string, theme: string): string => {
  const text = themeDeclarations(getDarkPageText(theme), " !important")
  return text && `@media (prefers-color-scheme: dark) { :where(${selector}) { ${text} } }`
}
