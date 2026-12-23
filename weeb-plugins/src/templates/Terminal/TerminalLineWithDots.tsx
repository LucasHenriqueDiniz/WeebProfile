/**
 * TerminalLineWithDots - Linha terminal com título e valor separados por pontos
 * Estilo terminal Linux - texto alinhado na base, dots na mesma linha
 */

import React from "react"
import { ExternalLink } from "../../utils/external-link"
import { AnimatedNumber } from "../AnimatedNumber"

interface TerminalLineWithDotsProps {
  title: string | React.ReactNode
  value: string | number
  className?: string
  titleClassName?: string
  valueClassName?: string
  titleStyle?: React.CSSProperties
  /** Makes the whole line a link; an href that is not http(s) leaves it plain. */
  href?: string
}

/** "Current Streak", "Contributed to": a label, not the name of a thing. */
const LABEL_LENGTH = 22

export function TerminalLineWithDots({
  title,
  value,
  className = "",
  titleClassName = "",
  valueClassName = "",
  titleStyle,
  href,
}: TerminalLineWithDotsProps): React.ReactElement {
  // One side gives way. A short label stays and its value is cut ("Favorite Game"); a long
  // title is cut and its value stays: it used to push the value out of the card and get cut
  // there itself, with no "…" (Dev.to articles, 23/12/2026).
  const isLabel = typeof title === "string" && title.length <= LABEL_LENGTH
  return (
    <ExternalLink
      href={href}
      className={`flex items-baseline gap-1 w-full overflow-hidden px-1 ${className}`}
      style={{
        fontFamily: "monospace, 'Courier New', Courier, 'Lucida Console', Monaco, ui-monospace",
        fontSize: "0.875rem",
        lineHeight: "1.25rem",
      }}
    >
      <span
        className={`font-semibold whitespace-nowrap truncate ${isLabel ? "flex-shrink-0" : "min-w-0"} ${titleClassName}`}
        style={{
          fontFamily: "monospace, 'Courier New', Courier, 'Lucida Console', Monaco, ui-monospace",
          fontSize: "0.875rem",
          color: "var(--terminal-color-warning, #ffaa00)",
          ...(titleStyle || {}),
        }}
      >
        {title}
      </span>
      <span
        className="flex-1 h-px opacity-50 self-end mb-1 min-w-2"
        style={{
          background: `repeating-linear-gradient(
            to right,
            var(--terminal-color-muted) 0,
            var(--terminal-color-muted) 2px,
            transparent 2px,
            transparent 4px
          )`,
        }}
      ></span>
      <span
        className={`text-terminal-muted whitespace-nowrap truncate pr-1 ${isLabel ? "min-w-0" : "flex-shrink-0"} ${valueClassName}`}
        style={{
          fontFamily: "monospace, 'Courier New', Courier, 'Lucida Console', Monaco, ui-monospace",
          fontSize: "0.875rem",
          maxWidth: isLabel ? undefined : "75%",
        }}
      >
        <AnimatedNumber value={value} />
      </span>
    </ExternalLink>
  )
}
