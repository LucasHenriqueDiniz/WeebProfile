/**
 * Font Registry
 *
 * Registry of available fonts and their definitions.
 * Used to generate @font-face CSS with local WOFF2 files.
 */

export interface FontDefinition {
  id: string
  family: string
  weight: number
  style: "normal" | "italic"
  file: string // Nome do arquivo
  subfolder: string // Subpasta em assets/ (Poppins ou JetBrainsMono)
}

export const fontRegistry: FontDefinition[] = [
  // Poppins (default style)
  {
    id: "poppins-400",
    family: "Poppins",
    weight: 400,
    style: "normal",
    file: "poppins-v24-latin_latin-ext-regular.woff2",
    subfolder: "Poppins",
  },
  {
    id: "poppins-500",
    family: "Poppins",
    weight: 500,
    style: "normal",
    file: "poppins-v24-latin_latin-ext-500.woff2",
    subfolder: "Poppins",
  },
  {
    id: "poppins-600",
    family: "Poppins",
    weight: 600,
    style: "normal",
    file: "poppins-v24-latin_latin-ext-600.woff2",
    subfolder: "Poppins",
  },
  {
    id: "poppins-700",
    family: "Poppins",
    weight: 700,
    style: "normal",
    file: "poppins-v24-latin_latin-ext-700.woff2",
    subfolder: "Poppins",
  },
  // JetBrains Mono (terminal style)
  {
    id: "jetbrainsmono-400",
    family: "JetBrains Mono",
    weight: 400,
    style: "normal",
    file: "jetbrains-mono-v24-latin_latin-ext-regular.woff2",
    subfolder: "JetBrainsMono",
  },
  {
    id: "jetbrainsmono-600",
    family: "JetBrains Mono",
    weight: 600,
    style: "normal",
    file: "jetbrains-mono-v24-latin_latin-ext-600.woff2",
    subfolder: "JetBrainsMono",
  },
]

/**
 * Get font IDs required for a style
 */
export function getFontsForStyle(styleName: string): string[] {
  if (styleName === "default") {
    return ["poppins-400", "poppins-500", "poppins-600", "poppins-700"]
  }
  if (styleName === "terminal") {
    return ["jetbrainsmono-400", "jetbrainsmono-600"]
  }
  return []
}

interface CardPlugin {
  enabled?: boolean
  sections?: string[]
  // Websites' style, in any of the shapes a config comes in
  websites_variant?: unknown
  nonEssential?: { websites_variant?: unknown }
  sectionConfigs?: { websites?: { websites_variant?: unknown } }
}

/** A custom section, or the websites drawn one by one. */
function hasDrawings(plugin: CardPlugin): boolean {
  if (plugin.sections?.includes("custom")) return true
  const variant =
    plugin.sectionConfigs?.websites?.websites_variant ??
    plugin.websites_variant ??
    plugin.nonEssential?.websites_variant
  return Boolean(plugin.sections?.includes("websites")) && (variant === "banner" || variant === "pill")
}

/**
 * The fonts of a card: its style's, plus Poppins in a terminal card with a drawing, which
 * writes in it too.
 */
export function getFontsForCard(styleName: string, plugins?: Record<string, CardPlugin | undefined>): string[] {
  const drawings =
    styleName === "terminal" && Object.values(plugins ?? {}).some((plugin) => plugin?.enabled && hasDrawings(plugin))
  return [...getFontsForStyle(styleName), ...(drawings ? getFontsForStyle("default") : [])]
}
