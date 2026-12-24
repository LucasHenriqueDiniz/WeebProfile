import { useLayoutEffect, useRef, type RefObject } from "react"
import { getPluginIcon } from "@/lib/plugin-icons"
import { FLIGHT } from "@/lib/landing/film"
import type { LiveCardId } from "@/lib/landing/live-cards"
import { cn } from "@/lib/utils"
import { burst } from "./effects"
import { stickerColour } from "./platforms"

/**
 * A plugin's sticker going from its row in the list to the card, along an arc. It lets go once
 * it is there, and what is under it draws itself. One transform from start to end.
 */
export function FlyingSticker({ id, stage }: { id: LiveCardId; stage: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null)
  const Icon = getPluginIcon(id)

  useLayoutEffect(() => {
    const element = ref.current
    const from = stage.current?.querySelector(`[data-spot="${id}"] [data-tile]`)?.getBoundingClientRect()
    const to = stage.current?.querySelector("[data-next]")?.getBoundingClientRect()
    if (!element || !from || !to) return
    const origin = stage.current!.getBoundingClientRect()
    const start = { x: from.left - origin.left + from.width / 2, y: from.top - origin.top + from.height / 2 }
    const end = { x: to.left - origin.left + to.width / 2, y: to.top - origin.top + to.height / 2 }
    const lift = Math.min(90, 30 + Math.hypot(end.x - start.x, end.y - start.y) * 0.18)
    const frames: Keyframe[] = [0, 0.25, 0.5, 0.75, 1].map((part) => ({
      transform: `translate(${start.x + (end.x - start.x) * part}px, ${
        start.y + (end.y - start.y) * part - lift * 4 * part * (1 - part)
      }px) translate(-50%, -50%) scale(${0.4 + 0.72 * part}) rotate(${-10 * Math.sin(part * Math.PI)}deg)`,
      offset: part * 0.8,
    }))
    const there = `translate(${end.x}px, ${end.y}px) translate(-50%, -50%)`
    frames.push({ transform: `${there} scale(0.96) rotate(1deg)`, offset: 0.9 }, { transform: there, offset: 1 })
    const trip = element.animate(frames, { duration: FLIGHT, easing: "linear", fill: "forwards" })
    trip.finished
      .then(() => {
        if (stage.current) burst(stage.current, end.x, end.y)
        element.animate(
          [
            { transform: there, opacity: 1 },
            { transform: `${there} translateY(-14px) scale(1.15) rotate(8deg)`, opacity: 0 },
          ],
          { duration: 260, delay: 60, fill: "both" }
        )
      })
      .catch(() => {})
    return () => trip.cancel()
  }, [id, stage])

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform">
      <span
        className={cn(
          "flex h-24 w-24 items-center justify-center rounded-[26px] border-2 border-[#14142b] text-[#14142b] shadow-[0_0_0_6px_#fff,0_0_0_8px_#14142b,0_9px_0_6px_#14142b]",
          stickerColour(id)
        )}
      >
        {Icon && <Icon className="h-12 w-12" />}
      </span>
    </div>
  )
}
