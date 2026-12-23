import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { isTall, loadLiveCards, type LiveCardId, type LiveCards } from "@/lib/landing/live-cards"
import { DRAW_TIME } from "./draw"
import { cheer, pasteLine } from "./effects"

/** What a slot of the README takes. */
export type SlotKind = "tall" | "short" | "any"

/** What Sora says, and the step it is about. */
export type Line = "pick" | "lands" | "copy" | "done" | "yours" | "sample"

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export interface Flight {
  key: number
  id: LiveCardId
  slot: number
  from: Box
  to: Box
}

export interface HeroShow {
  stage: RefObject<HTMLDivElement | null>
  cursor: RefObject<HTMLDivElement | null>
  cards: LiveCards | null
  /** The card in each slot. */
  placed: (LiveCardId | null)[]
  flights: Flight[]
  land: (flight: Flight) => void
  line: Line
  copied: boolean
  /** The line was pasted: the README is the one on GitHub, and no longer a draft. */
  live: boolean
  playing: boolean
  ended: boolean
  toggle: (id: LiveCardId) => void
  /** Puts a sticker that was dragged in the slot it was dropped on. */
  drop: (id: LiveCardId, slot: number, from: DOMRect) => void
  copy: () => void
  replay: () => void
  pause: () => void
  /** Spread on the stage: whoever gets to it stops the show and takes over. */
  stageProps: Record<"onPointerEnter" | "onPointerLeave" | "onFocus" | "onBlur", (event: never) => void>
}

const stillPage = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * The show at the top of the home. It plays what a person would do: a cursor presses a plugin,
 * its card flies to the README and draws itself, then others, and at last the line is copied
 * and the README is on GitHub. It starts once the page is loaded and the stage is on screen,
 * plays once, waits while someone is over it and never goes on after they did something.
 *
 * The elements are found by attribute in the stage: `data-chip`, `data-slot`, `data-copy` and
 * `data-address`. With reduced motion everything is in its final place from the start.
 */
export function useHeroShow(kinds: readonly SlotKind[], script: readonly LiveCardId[]): HeroShow {
  const stage = useRef<HTMLDivElement>(null)
  const cursor = useRef<HTMLDivElement>(null)
  const [still] = useState(stillPage)
  const [cards, setCards] = useState<LiveCards | null>(null)
  const [placed, setPlaced] = useState<(LiveCardId | null)[]>(() =>
    kinds.map((_, slot) => (still ? script[slot] : null))
  )
  const [flights, setFlights] = useState<Flight[]>([])
  const [line, setLine] = useState<Line>(still ? "yours" : "pick")
  const [copied, setCopied] = useState(false)
  const [live, setLive] = useState(still)
  const [phase, setPhase] = useState<"loading" | "playing" | "over">("loading")
  const [visible, setVisible] = useState(false)
  const [taken, setTaken] = useState(false)

  // What is in each slot or on its way there, for code that runs between two renders.
  const slots = useRef<(LiveCardId | null)[]>(placed)
  const order = useRef<number[]>([])
  const flightKey = useRef(0)
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)

  const find = useCallback((selector: string) => stage.current?.querySelector<HTMLElement>(selector) ?? null, [])
  const box = useCallback((rect: DOMRect): Box => {
    const origin = stage.current!.getBoundingClientRect()
    return { left: rect.left - origin.left, top: rect.top - origin.top, width: rect.width, height: rect.height }
  }, [])

  /** The slot a card goes to: a free one of its size, or the one that has had its card for longest. */
  const slotFor = useCallback(
    (id: LiveCardId) => {
      const fits = kinds.flatMap((kind, slot) => {
        const shown = find(`[data-slot="${slot}"]`)?.offsetParent
        return shown && (kind === "any" || (kind === "tall") === isTall(id)) ? [slot] : []
      })
      return fits.find((slot) => !slots.current[slot]) ?? order.current.find((slot) => fits.includes(slot)) ?? fits[0]
    },
    [find, kinds]
  )

  const send = useCallback(
    (id: LiveCardId, slot: number | undefined, from?: DOMRect) => {
      const start = from ?? find(`[data-chip="${id}"] [data-sticker]`)?.getBoundingClientRect()
      const end = find(`[data-slot="${slot}"]`)?.getBoundingClientRect()
      if (slot === undefined || !start || !end) return
      slots.current = slots.current.map((other, index) => (index === slot ? id : other === id ? null : other))
      order.current = [...order.current.filter((other) => other !== slot), slot]
      setPlaced((now) => now.map((other, index) => (index === slot || other === id ? null : other)))
      const flight = { key: ++flightKey.current, id, slot, from: box(start), to: box(end) }
      setFlights((now) => [...now.filter((other) => other.slot !== slot && other.id !== id), flight])
    },
    [box, find]
  )

  const land = useCallback((flight: Flight) => {
    setFlights((now) => now.filter((other) => other.key !== flight.key))
    if (slots.current[flight.slot] === flight.id)
      setPlaced((now) => now.map((id, index) => (index === flight.slot ? flight.id : id)))
  }, [])

  // The cards, once the page is done with what it needed first.
  useEffect(() => {
    let gone = false
    const load = () =>
      void loadLiveCards()
        .then((loaded) => {
          if (gone) return
          setCards(loaded)
          setPhase(still ? "over" : "playing")
        })
        // Without them the hero still has its words, its buttons and the field.
        .catch(() => {})
    const start = () =>
      "requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300)
    if (document.readyState === "complete") start()
    else window.addEventListener("load", start, { once: true })
    return () => {
      gone = true
      window.removeEventListener("load", start)
    }
  }, [still])

  useEffect(() => {
    if (!stage.current) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      // Half of the stage on a desktop; on a phone it is taller than what is left of the screen.
      rootMargin: "0px 0px -25% 0px",
      threshold: 0.2,
    })
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])

  const running = phase === "playing" && visible && !taken
  useEffect(() => {
    if (!running) return
    const abort = new AbortController()
    const { signal } = abort
    const sleep = (time: number) =>
      new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, time)
        signal.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true })
      })
    const pointer = cursor.current
    const goTo = async (selector: string, time: number) => {
      const target = find(selector)
      if (!target || !pointer) return
      // On a phone the plugins are a strip to swipe: the one it goes to is brought in first.
      const strip = target.closest<HTMLElement>(".overflow-x-auto")
      if (strip && target.offsetLeft + target.offsetWidth > strip.scrollLeft + strip.clientWidth) {
        strip.scrollTo({ left: target.offsetLeft - 60, behavior: "smooth" })
        await sleep(450)
      }
      const { left, top, width, height } = box(target.getBoundingClientRect())
      pointer.style.transitionDuration = `${time}ms`
      pointer.style.transform = `translate(${left + width * 0.55}px, ${top + height * 0.6}px)`
      pointer.style.opacity = "1"
      await sleep(time + 80)
    }
    const press = async (selector: string) => {
      const down = [{ scale: 1 }, { scale: 0.92 }, { scale: 1 }]
      find(selector)?.animate(down, { duration: 220, easing: "ease-out" })
      pointer?.firstElementChild?.animate([{ scale: 1 }, { scale: 0.78 }, { scale: 1 }], { duration: 220 })
      await sleep(130)
    }

    const play = async () => {
      setLine("pick")
      if (pointer && stage.current && pointer.style.opacity !== "1") {
        pointer.style.transitionDuration = "0ms"
        pointer.style.transform = `translate(${stage.current.clientWidth * 0.5}px, ${stage.current.clientHeight * 0.6}px)`
      }
      await sleep(700)
      let first = !slots.current.some(Boolean)
      for (const id of script) {
        const slot = slotFor(id)
        if (slot === undefined || slots.current.includes(id)) continue
        // On a phone the two visible slots are enough: nothing is thrown out to show another.
        if (slots.current[slot]) continue
        await goTo(`[data-chip="${id}"]`, first ? 850 : 480)
        await press(`[data-chip="${id}"]`)
        send(id, slot)
        await sleep(first ? 500 : 350)
        setLine("lands")
        // The first is seen from start to end; the next ones only confirm it.
        await sleep(first ? DRAW_TIME + 900 : 650)
        first = false
      }
      await sleep(DRAW_TIME - 200)
      setLine("copy")
      await goTo("[data-copy]", 750)
      await press("[data-copy]")
      setCopied(true)
      await sleep(350)
      if (stage.current) pasteLine(stage.current)
      await sleep(600)
      setLive(true)
      if (stage.current) cheer(stage.current)
      await sleep(900)
      setLine("done")
      setPhase("over")
    }
    play().catch(() => {})
    return () => {
      abort.abort()
      if (pointer) pointer.style.opacity = "0"
    }
  }, [running, box, find, script, send, slotFor])

  const takeOver = useCallback(() => {
    clearTimeout(leaving.current)
    setTaken(true)
    setPhase((now) => (now === "playing" ? "over" : now))
    setLine("yours")
  }, [])

  const hold = useCallback(() => {
    clearTimeout(leaving.current)
    setTaken(true)
  }, [])
  const release = useCallback(() => {
    clearTimeout(leaving.current)
    leaving.current = setTimeout(() => setTaken(false), 900)
  }, [])
  useEffect(() => () => clearTimeout(leaving.current), [])

  const toggle = useCallback(
    (id: LiveCardId) => {
      takeOver()
      if (!slots.current.includes(id)) return send(id, slotFor(id))
      slots.current = slots.current.map((other) => (other === id ? null : other))
      setPlaced((now) => now.map((other) => (other === id ? null : other)))
      setFlights((now) => now.filter((flight) => flight.id !== id))
    },
    [send, slotFor, takeOver]
  )

  return {
    stage,
    cursor,
    cards,
    placed,
    flights,
    land,
    // Whoever is over a show that has stopped for them is told why.
    line: taken && phase === "playing" ? "yours" : line,
    copied,
    live,
    playing: phase === "playing" && !taken,
    ended: phase === "over",
    toggle,
    drop: useCallback(
      (id: LiveCardId, slot: number, from: DOMRect) => {
        takeOver()
        send(id, slot, from)
      },
      [send, takeOver]
    ),
    copy: useCallback(() => {
      takeOver()
      setLine("sample")
    }, [takeOver]),
    pause: takeOver,
    replay: useCallback(() => {
      slots.current = kinds.map(() => null)
      order.current = []
      setPlaced(slots.current)
      setFlights([])
      setCopied(false)
      setLive(false)
      setTaken(false)
      setPhase("playing")
    }, [kinds]),
    stageProps: {
      onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && hold(),
      onPointerLeave: (event: React.PointerEvent) => event.pointerType === "mouse" && release(),
      onFocus: (event: React.FocusEvent) => event.target.matches(":focus-visible") && hold(),
      onBlur: release,
    } as unknown as HeroShow["stageProps"],
  }
}
