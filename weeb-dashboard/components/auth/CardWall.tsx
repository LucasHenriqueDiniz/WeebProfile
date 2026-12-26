import { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { drawCard } from "@/components/landing/hero/draw"
import { LiveCard } from "@/components/landing/hero/LiveCard"
import { platformName, stickerColour } from "@/components/landing/hero/platforms"
import { useTranslations } from "@/i18n/use-translations"
import type { LiveCardData } from "@/lib/landing/live-cards"
import { GAP, landed, loadWallCards, turned, WALL, wallShape, type OnWall, type WallCards } from "@/lib/landing/wall"
import { getPluginIcon } from "@/lib/plugin-icons"
import { cn } from "@/lib/utils"

const BETWEEN_MS = 2300
const SLIDE_MS = 700
/** The wall stands still for whoever is typing, until this long after the last key. */
const TYPING_MS = 4000
/** From here on (`lg`) the wall is beside the form; under it, a strip on top. */
const BESIDE = "(min-width: 1024px)"

/** Where the wall was: Clerk's steps and the two ways in are routes, and each mounts the page again. */
const kept: { cards: WallCards | null; turn: number; paused: boolean } = { cards: null, turn: 0, paused: false }

const matches = (query: string) => window.matchMedia(query).matches

/**
 * What the site makes, next to the form that leads to it: the plugins' own examples, on cards the
 * colour of their category. One at a time a card lands on the wall and draws itself, its numbers
 * counting up, as they do in a README. `start`: the form is there. Until then the cards are only
 * their frames, so that nothing of this comes before the buttons.
 */
export function CardWall({ start, className }: { start: boolean; className?: string }) {
  const t = useTranslations("landing.hero.film")
  const frame = useRef<HTMLDivElement>(null)
  const rows = useRef<(HTMLUListElement | null)[]>([])
  const [still] = useState(() => matches("(prefers-reduced-motion: reduce)"))
  const [room, setRoom] = useState({ width: 0, height: 0, across: false })
  const [cards, setCards] = useState(kept.cards)
  const [arriving] = useState(!kept.cards)
  const [paused, setPaused] = useState(kept.paused)
  const [typing, setTyping] = useState(false)
  const [turn, setTurn] = useState(kept.turn)
  const shown = useRef(turn)

  useLayoutEffect(() => {
    const element = frame.current
    if (!element) return
    const measure = () => {
      const next = { width: element.clientWidth, height: element.clientHeight, across: !matches(BESIDE) }
      setRoom((now) =>
        now.width === next.width && now.height === next.height && now.across === next.across ? now : next
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const { across, size, lines } = useMemo(() => wallShape(room.width, room.height, room.across), [room])
  const count = lines.length

  useEffect(() => {
    if (!start || kept.cards) return
    let gone = false
    const load = () =>
      void loadWallCards()
        .then((loaded) => {
          kept.cards = loaded
          if (!gone) startTransition(() => setCards(loaded))
        })
        // Without them the wall keeps its colours and its names.
        .catch(() => {})
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 1000 })
    else setTimeout(load, 200)
    return () => {
      gone = true
    }
  }, [start])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const onInput = () => {
      setTyping(true)
      clearTimeout(timer)
      timer = setTimeout(() => setTyping(false), TYPING_MS)
    }
    document.addEventListener("input", onInput)
    return () => {
      document.removeEventListener("input", onInput)
      clearTimeout(timer)
    }
  }, [])

  const playing = !!cards && !still && !paused && !typing
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setTurn(turn + 1), BETWEEN_MS)
    return () => clearTimeout(timer)
  }, [playing, turn])

  // The line has the new card already: it starts from where it was, and the card comes in with it.
  useLayoutEffect(() => {
    if (turn === shown.current) return
    shown.current = kept.turn = turn
    const line = (turn - 1) % count
    const row = rows.current[line]
    const card = row?.lastElementChild
    if (!row || !(card instanceof HTMLElement)) return
    const far = (across ? card.offsetWidth : card.offsetHeight) + GAP
    const from = across ? `translateX(${-far}px)` : `translateY(${line % 2 === 0 ? -far : far}px)`
    row.animate([{ transform: from }, { transform: "none" }], {
      duration: SLIDE_MS,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    })
    const drawing = card.querySelector("[data-live-card]")?.shadowRoot
    if (drawing) drawCard(drawing)
    // A new size of the wall is not a card that lands.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn])

  const Control = paused ? Play : Pause
  const control = t(paused ? "play" : "pause")

  return (
    <div ref={frame} className={cn("overflow-hidden", className)}>
      <div aria-hidden inert className="absolute inset-0">
        {room.width > 0 &&
          lines.map((ring, line) => (
            <ul
              key={line}
              ref={(element) => {
                rows.current[line] = element
              }}
              // The last of the list is the one that landed last, at the open end of the line.
              className={cn(
                "absolute flex",
                across
                  ? "left-4 top-4 flex-row-reverse"
                  : line % 2 === 0
                    ? "top-6 flex-col-reverse"
                    : "bottom-8 flex-col"
              )}
              style={{ gap: GAP, ...(!across && { width: size, right: line * (size + GAP) + GAP }) }}
            >
              {turned(ring, landed(turn, line, count))
                .reverse()
                .map(({ id, key }) => (
                  <WallCard key={key} id={id} size={size} card={cards?.[id]} arriving={arriving} />
                ))}
            </ul>
          ))}
      </div>
      {cards && (
        // On a phone the whole strip is the button: one of 44px would cover the card under it.
        <button
          type="button"
          onClick={() => setPaused((kept.paused = !paused))}
          aria-label={control}
          title={control}
          className="absolute inset-0 z-10 flex items-start justify-end p-2 motion-reduce:hidden lg:inset-auto lg:bottom-5 lg:left-5 lg:p-0"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-foreground bg-card transition-colors hover:bg-accent lg:h-11 lg:w-11 lg:rounded-xl lg:shadow-ledge-sm">
            <Control className="h-4 w-4 lg:h-[18px] lg:w-[18px]" aria-hidden />
          </span>
        </button>
      )}
    </div>
  )
}

/** An example with the name of its plugin, on the colour of its category. */
export function WallCard({
  id,
  size,
  card,
  arriving = false,
}: {
  id: OnWall
  size: number
  card?: LiveCardData
  /** The frame was there before its example. */
  arriving?: boolean
}) {
  const Icon = getPluginIcon(id)
  return (
    <li
      className={cn("flex-none rounded-[20px] border-2 border-foreground p-1.5 pt-0 shadow-ledge", stickerColour(id))}
      style={{ width: size }}
    >
      <p className="flex h-10 items-center gap-2 px-2 text-[15px] font-extrabold text-[#14142b]">
        {Icon && <Icon className="h-[18px] w-[18px] flex-none" />}
        <span className="truncate">{platformName(id)}</span>
      </p>
      <div className="overflow-hidden rounded-[13px] bg-paper p-2">
        <div style={{ aspectRatio: `415 / ${WALL[id]}` }}>
          {card && (
            <div className={arriving ? "loading-in" : undefined}>
              <LiveCard card={card} />
            </div>
          )}
        </div>
      </div>
    </li>
  )
}
