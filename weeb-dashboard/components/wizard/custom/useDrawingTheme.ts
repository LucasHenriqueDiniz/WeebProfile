import { useMemo } from "react"
import {
  getDarkPageText,
  getDefaultThemeVariables,
  getTerminalThemeVariables,
  getThemeVariantVariables,
} from "@weeb/weeb-plugins/themes/theme-utils"
import { useWizardStore } from "@/stores/wizard-store"

export type Page = "light" | "dark"

interface ThemeChoice {
  style: "default" | "terminal"
  theme: string
  colorMode?: string
  custom?: Record<string, string>
  page: Page
}

/** As `PluginStyles` and the Custom section give them to the card on the stage. */
function drawingTheme({ style, theme, colorMode, custom, page }: ThemeChoice): Record<string, string> {
  const variables: Record<string, string> =
    colorMode === "auto"
      ? getThemeVariantVariables(style, theme, page, custom)
      : style === "terminal"
        ? { ...getTerminalThemeVariables(theme) }
        : { ...getDefaultThemeVariables(theme, custom), ...(page === "dark" ? getDarkPageText(theme) : {}) }
  if (style !== "terminal") return variables
  return Object.fromEntries(
    Object.entries(variables).map(([name, value]) => [name.replace("--terminal-color-", "--default-color-"), value])
  )
}

/** The colors a drawing reads in this card, by the names of the default style, on this GitHub page. */
export function useDrawingTheme(page: Page): Record<string, string> {
  const style = useWizardStore((state) => state.style)
  const theme = useWizardStore((state) => state.theme)
  const colorMode = useWizardStore((state) => state.colorMode)
  const custom = useWizardStore((state) => state.customThemeColors)
  return useMemo(() => drawingTheme({ style, theme, colorMode, custom, page }), [style, theme, colorMode, custom, page])
}
