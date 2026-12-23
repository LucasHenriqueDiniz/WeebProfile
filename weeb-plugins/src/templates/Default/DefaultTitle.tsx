/**
 * DefaultTitle - Título para estilo default
 */

import React from "react"

interface DefaultTitleProps {
  icon?: React.ReactElement
  title: string
  subtitle?: string | null
}

export function DefaultTitle({ icon, title, subtitle }: DefaultTitleProps): React.ReactElement {
  const iconElement =
    icon && React.isValidElement(icon) ? (
      <div
        className="flex flex-shrink-0 items-center text-default-highlight fill-default-highlight"
        style={{ fill: "var(--default-color-highlight)", color: "var(--default-color-highlight)" }}
      >
        {React.cloneElement(icon as React.ReactElement<any>, {
          className: `${(icon as any).props?.className || ""} text-default-highlight fill-default-highlight`.trim(),
          style: { fill: "var(--default-color-highlight)", color: "var(--default-color-highlight)" },
        })}
      </div>
    ) : null

  return (
    <div
      className="w-full overflow-hidden flex items-center gap-1.5 border-0 border-b border-solid my-1.5"
      style={{
        // Fixed: the icon's own line height used to set it, and pushed the icon up.
        height: 28,
        boxSizing: "border-box",
        // The rule is quieter than the title over it.
        borderColor: "color-mix(in srgb, var(--default-color-highlight) 45%, transparent)",
      }}
    >
      {iconElement}
      <div className="flex justify-between items-center gap-3 w-full min-w-0">
        <h2 className="text-xl text-default-highlight font-semibold truncate" style={{ lineHeight: "26px" }}>
          {title}
        </h2>
        {subtitle && <h3 className="text-sm text-default-muted whitespace-nowrap flex-shrink-0">{subtitle}</h3>}
      </div>
    </div>
  )
}
