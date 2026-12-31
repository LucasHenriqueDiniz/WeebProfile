"use client"

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react"
import { ChevronDown, ChevronUp, Maximize2, X } from "lucide-react"
import { BUTTON_ICON } from "@/components/landing/sticker"
import { FitWidth } from "@/components/preview/FitWidth"
import { GITHUB_PAGE, GithubPageToggle, type GithubPage } from "@/components/preview/GithubPage"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme-store"

export interface CardSection {
  plugin: string
  section: string
}

/** A half-width card is drawn larger where the column has room, to be read from further away. */
const GROW = 1.4

interface StageProps {
  /** Draws the card for the GitHub page picked. */
  children: (page: GithubPage) => ReactNode
  size: "half" | "full"
  /** The sections of the card, in the order they are drawn. Empty shows where the card will be. */
  sections: CardSection[]
  /** The card shows the person's own data, not the sample's. */
  yours?: boolean
  /** The one open in the editor: the card scrolls to it and outlines it. */
  current?: CardSection | null
  /** A section pressed on the card. */
  onPick?: (section: CardSection) => void
  className?: string
}

/**
 * The card as it will look in the README, always in view while it is edited: on GitHub's light
 * or dark page, scaled to the column. On a phone it is a strip over the editor that can be
 * hidden or opened to the whole screen; the same element all along, so the card never reloads.
 */
export function Stage({ children, size, sections, yours, current, onPick, className }: StageProps) {
  const t = useTranslations("wizard.editor")
  const siteTheme = useThemeStore((state) => state.resolvedTheme)
  const [page, setPage] = useState<GithubPage>(siteTheme)
  const [expanded, setExpanded] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [scale, setScale] = useState(1)
  const scrollRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const width = size === "half" ? 415 : 830
  const empty = sections.length === 0
  const outline = useOutline({ cardRef, scrollRef, sections, current })

  useEffect(() => {
    if (!expanded) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setExpanded(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [expanded])

  const pick = (event: MouseEvent) => {
    // The card's own links are for the README, not for here.
    event.preventDefault()
    const found = sectionAt(event.target as Element, cardRef.current, sections)
    if (found) {
      setExpanded(false)
      onPick?.(found)
    }
  }

  return (
    <section
      aria-label={t("preview")}
      className={cn("desk-soft flex min-h-0 min-w-0 flex-col", expanded ? "fixed inset-0 z-50" : className)}
    >
      <header className="flex h-12 flex-none items-center md:h-[52px] gap-2 border-b-2 border-foreground bg-card pl-4 pr-1.5">
        <p className="min-w-0 flex-1 truncate text-[14px] text-muted-foreground">
          <span className="font-mono font-medium text-foreground">README.md</span>
          <span className="max-md:sr-only"> · {t(yours && !empty ? "yours" : "sample")}</span>
        </p>
        <span className="hidden font-mono text-[13px] text-muted-foreground lg:inline">
          {width} px{!empty && Math.round(scale * 100) !== 100 && ` · ${Math.round(scale * 100)}%`}
        </span>
        <GithubPageToggle page={page} onChange={setPage} />
        {!empty && (
          <button
            ref={closeRef}
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-label={t(expanded ? "collapse" : "expand")}
            title={t(expanded ? "collapse" : "expand")}
            className={cn(BUTTON_ICON, "w-10")}
          >
            {expanded ? <X className="h-5 w-5" /> : <Maximize2 className="h-[18px] w-[18px]" />}
          </button>
        )}
        {!expanded && (
          <button
            type="button"
            onClick={() => setHidden((value) => !value)}
            aria-expanded={!hidden}
            aria-label={t(hidden ? "show" : "hide")}
            className={cn(BUTTON_ICON, "w-10 md:hidden")}
          >
            {hidden ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}
          </button>
        )}
      </header>

      <div
        ref={scrollRef}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain",
          !expanded && "max-md:h-[24dvh] max-md:flex-none",
          !expanded && hidden && "max-md:hidden"
        )}
      >
        <div
          className={cn(
            "mx-auto min-h-full p-3 md:p-4",
            expanded && "max-w-[920px] md:py-8",
            !expanded && "max-md:p-0"
          )}
        >
          <div
            className={cn(
              "overflow-hidden border-foreground p-3",
              expanded ? "rounded-2xl border-2" : "md:rounded-2xl md:border-2 max-md:min-h-[24dvh]"
            )}
            style={{ background: GITHUB_PAGE[page] }}
          >
            {empty ? (
              <EmptyCard page={page} />
            ) : (
              // The keyboard reaches the same sections through the list of the card.
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
              <div ref={cardRef} className={cn("relative", onPick && "cursor-pointer")} onClickCapture={pick}>
                <FitWidth width={width} grow={size === "half" ? GROW : 1} onScale={setScale}>
                  {children(page)}
                </FitWidth>
                {outline && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute rounded-[10px] border-[3px] border-pink-400 transition-[top,height] duration-200"
                    style={outline}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/** Before the first section: the README with the place the card will take. */
function EmptyCard({ page }: { page: GithubPage }) {
  const t = useTranslations("wizard.editor")
  const line = page === "dark" ? "bg-white/15" : "bg-black/10"
  return (
    <div className={cn("mx-auto max-w-[415px]", page === "dark" ? "text-[#e6edf3]" : "text-[#1f2328]")}>
      <div className="hidden space-y-2 pb-4 pt-1 md:block" aria-hidden>
        <span className={cn("block h-5 w-2/5 rounded", line)} />
        <span className={cn("block h-3 w-4/5 rounded", line)} />
      </div>
      <div
        className={cn(
          "flex items-center gap-4 rounded-2xl border-2 border-dashed p-4 md:flex-col md:py-10 md:text-center",
          page === "dark" ? "border-white/40" : "border-black/40"
        )}
      >
        <img
          src="/sora/sora_main.webp"
          alt=""
          width={112}
          height={112}
          draggable={false}
          className="h-20 w-20 flex-none object-contain md:h-28 md:w-28"
        />
        <div>
          <p className="text-[17px] font-extrabold">{t("stageEmpty")}</p>
          <p className="mt-1 text-[14px] leading-snug opacity-80">{t("stageEmptyHint")}</p>
        </div>
      </div>
    </div>
  )
}

/**
 * The elements of the card's sections, matched to the list. Most carry `plugin-section` as
 * their id, but not all, so when there are as many as in the list the order says which is
 * which; when a section draws nothing the ids decide.
 */
function sectionElements(card: Element | null, sections: CardSection[]): (Element | undefined)[] {
  const doc = card?.querySelector("iframe")?.contentDocument
  if (!doc) return []
  const drawn = Array.from(doc.querySelectorAll("#svg-main section[id]")).filter(
    (element) => !element.id.endsWith("-plugin") && !element.parentElement?.closest('section[id]:not([id$="-plugin"])')
  )
  if (drawn.length === sections.length) return drawn
  return sections.map(({ plugin, section }) => {
    const id = `${plugin}-${section}`.replace(/_/g, "-")
    return drawn.find((element) => element.id === id)
  })
}

function sectionAt(target: Element, card: Element | null, sections: CardSection[]): CardSection | undefined {
  const index = sectionElements(card, sections).findIndex((element) => element?.contains(target))
  return sections[index]
}

interface OutlineBox {
  top: number
  left: number
  width: number
  height: number
}

/** Where the open section is on the card, brought into view when it changes. */
function useOutline({
  cardRef,
  scrollRef,
  sections,
  current,
}: {
  cardRef: RefObject<HTMLDivElement | null>
  scrollRef: RefObject<HTMLDivElement | null>
  sections: CardSection[]
  current?: CardSection | null
}): OutlineBox | null {
  const [box, setBox] = useState<OutlineBox | null>(null)
  const index = current
    ? sections.findIndex((item) => item.plugin === current.plugin && item.section === current.section)
    : -1
  const list = sections.map(({ plugin, section }) => `${plugin}/${section}`).join()
  const shown = useRef("")

  useLayoutEffect(() => {
    if (index < 0) {
      setBox(null)
      shown.current = ""
      return
    }
    // The card is drawn in its own document, which grows as fonts and pictures arrive and
    // answers to every option changed: followed by looking, a few times a second.
    const follow = () => {
      const card = cardRef.current
      const frame = card?.querySelector("iframe")
      const element = sectionElements(card, sections)[index]
      if (!card || !frame || !element) return
      const outer = card.getBoundingClientRect()
      const frameBox = frame.getBoundingClientRect()
      const scale = frame.offsetWidth ? frameBox.width / frame.offsetWidth : 1
      const own = element.getBoundingClientRect()
      const next = {
        top: Math.round(frameBox.top - outer.top + own.top * scale) - 4,
        left: Math.round(frameBox.left - outer.left + own.left * scale) - 4,
        width: Math.round(own.width * scale) + 8,
        height: Math.round(own.height * scale) + 8,
      }
      setBox((last) =>
        last &&
        last.top === next.top &&
        last.left === next.left &&
        last.width === next.width &&
        last.height === next.height
          ? last
          : next
      )
      const scroller = scrollRef.current
      const name = `${list}#${index}`
      if (scroller && shown.current !== name && own.height > 0) {
        shown.current = name
        const top = scroller.scrollTop + outer.top - scroller.getBoundingClientRect().top + next.top
        const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        scroller.scrollTo?.({ top: Math.max(0, top - 24), behavior: calm ? "auto" : "smooth" })
      }
    }
    follow()
    const timer = window.setInterval(follow, 300)
    return () => window.clearInterval(timer)
    // `list` stands for `sections`, a new array on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, list])

  return box
}
