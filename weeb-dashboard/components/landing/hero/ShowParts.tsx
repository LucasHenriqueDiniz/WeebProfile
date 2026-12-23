import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { Copy, Check, RotateCcw } from "lucide-react"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { BUTTON_COPY_SM } from "../sticker"
import { burst } from "./effects"
import type { Flight, HeroShow, Line } from "./useHeroShow"

const STEP: Record<Line, number> = { pick: 1, lands: 2, copy: 3, done: 0, yours: 1, sample: 3 }

/** The number of a step, on the edge of the part it is about. The one being shown is filled. */
export function Pin({ step, line, className }: { step: 1 | 2 | 3; line: Line; className?: string }) {
  const active = STEP[line] === step
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-8 w-8 flex-none items-center justify-center rounded-full border-2 border-foreground font-display text-[15px] text-[#14142b] transition-[transform,background-color] duration-200",
        active ? "scale-110 bg-cyan-400" : "bg-white",
        className
      )}
    >
      {step}
    </span>
  )
}

/** Sora saying what is going on, in one line. */
export function SoraSays({ show, text, className }: { show: HeroShow; text?: string; className?: string }) {
  const t = useTranslations("landing.hero")
  const says = text ?? t(`show.${show.line}`)
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <p
        key={says}
        className="show-pop relative rounded-2xl rounded-br-sm border-2 border-foreground bg-card px-3.5 py-2 text-[15px] font-bold leading-snug shadow-ledge-sm md:text-[16px]"
      >
        {says}
      </p>
      {show.ended && show.live && (
        <button
          type="button"
          onClick={show.replay}
          aria-label={t("show.replay")}
          title={t("show.replay")}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-xl border-2 border-foreground bg-card transition-colors hover:bg-accent motion-reduce:hidden"
        >
          <RotateCcw className="h-[18px] w-[18px]" aria-hidden />
        </button>
      )}
    </div>
  )
}

/** The pointer of the show, with whose hand it is: what it does is what the visitor would do. */
export function ShowCursor({ show }: { show: HeroShow }) {
  const t = useTranslations("landing.hero")
  return (
    <div
      ref={show.cursor}
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-30 opacity-0 transition-[transform,opacity]"
      style={{ transitionTimingFunction: "cubic-bezier(0.45, 0, 0.2, 1)" }}
    >
      <div className="origin-top-left">
        <svg width="34" height="38" viewBox="0 0 34 38" className="drop-shadow-[0_3px_0_#14142b]">
          <path
            d="M4 3.5 29 18.2 17.6 21l-6.1 10.4z"
            fill="#fff"
            stroke="#14142b"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute left-7 top-7 whitespace-nowrap rounded-full bg-[#14142b] px-2.5 py-0.5 text-[13px] font-extrabold text-white">
          {t("show.you")}
        </span>
      </div>
    </div>
  )
}

/**
 * A sticker on its way to the README, along an arc. It is laid out where it lands and moved
 * back to where it left from, so all of it is one transform.
 */
export function FlyingSticker({
  flight,
  show,
  children,
  peel = false,
  style,
}: {
  flight: Flight
  show: HeroShow
  children: ReactNode
  /** The sticker is not the card itself: it lets go once the card is under it. */
  peel?: boolean
  style?: CSSProperties
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { land, stage } = show

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      land(flight)
      return
    }
    const target = element.getBoundingClientRect()
    const origin = stage.current!.getBoundingClientRect()
    const center = { x: target.left - origin.left + target.width / 2, y: target.top - origin.top + target.height / 2 }
    const dx = flight.from.left + flight.from.width / 2 - center.x
    const dy = flight.from.top + flight.from.height / 2 - center.y
    const small = flight.from.width / target.width
    const lift = Math.min(90, 30 + Math.hypot(dx, dy) * 0.18)
    const frames: Keyframe[] = [0, 0.25, 0.5, 0.75, 1].map((part) => {
      const left = 1 - part
      const size = small + (1.12 - small) * part
      return {
        transform: `translate(${dx * left}px, ${dy * left - lift * 4 * part * left}px) scale(${size}) rotate(${-10 * Math.sin(part * Math.PI)}deg)`,
        offset: part * 0.8,
      }
    })
    frames.push({ transform: "scale(0.96) rotate(1deg)", offset: 0.9 }, { transform: "none", offset: 1 })
    const trip = element.animate(frames, { duration: 620, easing: "linear" })
    let done = false
    const arrive = () => {
      if (done) return
      done = true
      if (!stage.current) return
      burst(stage.current, center.x, center.y)
      if (!peel) return land(flight)
      element
        .animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-14px) scale(1.15) rotate(8deg)" }], {
          duration: 260,
          delay: 120,
          fill: "both",
        })
        .finished.then(() => land(flight))
        .catch(() => {})
    }
    trip.finished.then(arrive).catch(() => {})
    return () => {
      done = true
      trip.cancel()
    }
  }, [flight, land, peel, stage])

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-20 flex items-center justify-center"
      style={{ ...flight.to, ...style }}
    >
      <div ref={ref} className={peel ? undefined : "h-full w-full"}>
        {children}
      </div>
    </div>
  )
}

/** The line to paste. Of an example, so it is shown and never put in the visitor's clipboard. */
export function CodeBar({ show, className }: { show: HeroShow; className?: string }) {
  const t = useTranslations("landing.hero")
  return (
    <div className={cn("flex items-center gap-3 bg-[#14142b] py-1.5 pl-4 pr-1.5 text-white", className)}>
      <code data-line className="min-w-0 flex-1 truncate text-[14px]">
        ![<span className="text-cyan-300">{t("show.alt")}</span>](https://weebprofile-dashboard.pages.dev/svg/sora.svg)
      </code>
      <button type="button" data-copy onClick={show.copy} className={cn(BUTTON_COPY_SM, "border-cyan-400 shadow-none")}>
        {show.copied ? (
          <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
        ) : (
          <Copy className="h-4 w-4" aria-hidden />
        )}
        {t(show.copied ? "show.copied" : "show.copyButton")}
      </button>
    </div>
  )
}

/** The README's address: a draft until the line is pasted, then the one on GitHub. */
export function ReadmeBar({ show, name = "sora", className }: { show: HeroShow; name?: string; className?: string }) {
  const t = useTranslations("landing.hero")
  return (
    <div data-address className={cn("flex h-11 items-center gap-2 px-4", className)}>
      <span className="truncate font-mono text-[14px] font-medium">{name} / README.md</span>
      <span
        key={show.live ? "live" : "draft"}
        className={cn(
          "ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-2.5 text-[13px] font-extrabold",
          show.live ? "show-pop border-foreground bg-emerald-300 text-[#14142b]" : "border-transparent bg-muted"
        )}
      >
        {show.live && <Check className="h-3.5 w-3.5" strokeWidth={3.5} aria-hidden />}
        {t(show.live ? "show.live" : "show.draft")}
      </span>
    </div>
  )
}
