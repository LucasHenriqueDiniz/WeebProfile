/** The theme colors a drawing reads, by the names of the default style. */
const THEME_COLORS = ["default", "highlight", "muted", "muted-light", "raw", "success", "surface", "background"]

/** What gives a drawing its colors in a terminal card, by the names it reads them. */
export const TERMINAL_COLORS: Readonly<Record<string, string>> = Object.fromEntries(
  THEME_COLORS.map((name) => [`--default-color-${name}`, `var(--terminal-color-${name})`])
)
