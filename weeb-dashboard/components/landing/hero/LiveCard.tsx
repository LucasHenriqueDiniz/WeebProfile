import { useLayoutEffect, useRef } from "react"
import { FitWidth } from "@/components/preview/FitWidth"
import type { LiveCardData } from "@/lib/landing/live-cards"
import { useThemeStore } from "@/stores/theme-store"
import { drawCard } from "./draw"

/**
 * A plugin's example as real elements, scaled down to the room it is given. It lives in a
 * shadow root: a card has its own classes, and the page's would reach it. `draw` makes it
 * appear piece by piece.
 */
export function LiveCard({ card, draw = false }: { card: LiveCardData; draw?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const dark = useThemeStore((state) => state.resolvedTheme) === "dark"

  useLayoutEffect(() => {
    if (!host.current) return
    const root = host.current.shadowRoot ?? host.current.attachShadow({ mode: "open" })
    root.innerHTML = `<style>${card.css}</style>${card.html}`
    if (draw) drawCard(root)
    // `draw` is how it arrives, not something that changes while it is here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card])

  return (
    <FitWidth width={card.width}>
      <div
        ref={host}
        data-live-card
        // Links of the example, and nothing to read: the button it belongs to has the name.
        inert
        aria-hidden
        data-dark={dark || undefined}
        className="overflow-hidden text-left"
        style={{ height: card.height }}
      />
    </FitWidth>
  )
}
