/**
 * TerminalHorizontalMultipleItemsBar - Barra horizontal com múltiplos itens para estilo terminal
 */

import React from "react"
import { useAnimations } from "../animations"
import type { HorizontalMultipleItem } from "../Default/HorizontalMultipleItemsBar"

interface TerminalHorizontalMultipleItemsBarProps {
  items: HorizontalMultipleItem[]
  total?: number
}

/** More blocks than the widest card fits: each segment clips its own. */
const BLOCKS = "█".repeat(120)

/**
 * One 20px line of blocks, each segment as wide as its share of the total.
 *
 * It used to count characters, 58 in half and 116 in full, which is wider than the line in
 * the fonts "monospace" resolves to: the overflow was cut, so the last items lost their
 * color and the first one read as a bigger share than it has (MyAnimeList's plan to watch,
 * the small languages of GitHub and WakaTime). A segment's color comes in `color`, from its
 * class or its style.
 */
export function TerminalHorizontalMultipleItemsBar({
  items,
  total,
}: TerminalHorizontalMultipleItemsBarProps): React.ReactElement {
  const totalValue = Math.max(1, total || items.reduce((acc, item) => acc + item.value, 0))
  const animations = useAnimations()

  return (
    <div
      className={`flex w-full h-5 px-1 overflow-hidden text-sm leading-5 font-mono${animations ? " weeb-bar" : ""}`}
      style={{ boxSizing: "border-box" }}
    >
      {items
        .filter((item) => item.value > 0)
        .map((item, index) => (
          <span
            className={`block h-5 overflow-hidden whitespace-nowrap flex-shrink-0 ${item.className ?? ""}`.trim()}
            style={{ width: `${(item.value / totalValue) * 100}%`, ...(item.style ?? {}) }}
            key={`${index}-${item.value}`}
          >
            {BLOCKS}
          </span>
        ))}
    </div>
  )
}
