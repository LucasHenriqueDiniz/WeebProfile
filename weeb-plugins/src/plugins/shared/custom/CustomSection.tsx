import React from "react"
import type { DrawnSection } from "./source"

/** The theme colors a drawing reads, by the names of the default style. */
const THEME_COLORS = ["default", "highlight", "muted", "muted-light", "raw", "success", "surface", "background"]

const TERMINAL_COLORS = Object.fromEntries(
  THEME_COLORS.map((name) => [`--default-color-${name}`, `var(--terminal-color-${name})`])
)

interface CustomSectionProps {
  plugin: string
  /** The engine's output: nothing else may go into this section's markup. */
  drawing: DrawnSection
  style: "default" | "terminal"
}

/**
 * The "Custom" section. Inline styles only and no class names: this folder is out of Tailwind's
 * reach on purpose. The box is a div of its own because half cards force every section to the
 * width of its container (`!important`), which in the terminal is 16px short of the card.
 */
export function CustomSection({ plugin, drawing, style }: CustomSectionProps): React.ReactElement {
  const terminal = style === "terminal"
  const colors = terminal ? (TERMINAL_COLORS as React.CSSProperties) : {}
  return (
    <section
      id={`${plugin}-custom`}
      style={{
        display: "block",
        boxSizing: "border-box",
        padding: drawing.gap ? `${drawing.gap}px 0` : 0,
        height: drawing.sectionHeight,
        lineHeight: 0,
        ...colors,
      }}
    >
      <div
        style={{
          boxSizing: "border-box",
          width: drawing.width,
          height: drawing.height,
          // The terminal body has 8px on each side, and the drawing goes from edge to edge
          margin: terminal ? "0 -8px" : 0,
          padding: 0,
          overflow: "hidden",
          isolation: "isolate",
          position: "relative",
          // What a drawing writes in without a font of its own, in the terminal too
          fontFamily: "Poppins, sans-serif",
        }}
        dangerouslySetInnerHTML={{ __html: drawing.svg }}
      />
    </section>
  )
}
