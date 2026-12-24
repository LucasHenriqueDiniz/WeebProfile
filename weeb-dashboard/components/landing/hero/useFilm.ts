import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { firstBeat, makeFilm, poseOf, type Step } from "@/lib/landing/film"
import { loadLiveCards, type LiveCardId, type LiveCards } from "@/lib/landing/live-cards"
import { cheer } from "./effects"

const matches = (query: string) => window.matchMedia(query).matches

/**
 * Plays the hero's film (lib/landing/film.ts). It starts once the page is loaded and the screen
 * is in view, plays once, and waits while someone is about to press something in it. With
 * reduced motion it is the last frame from the start, and a step goes to its complete frame.
 */
export function useFilm(picks: readonly LiveCardId[], phonePicks: readonly LiveCardId[]) {
  const stage = useRef<HTMLDivElement>(null)
  const pointer = useRef<HTMLDivElement>(null)
  const [still] = useState(() => matches("(prefers-reduced-motion: reduce)"))
  // Decided once: a film that changed length half way would lose its place.
  const [cast] = useState(() => (matches("(min-width: 640px)") ? picks : phonePicks))
  const film = useMemo(() => makeFilm(cast), [cast])
  const last = film.length - 1

  const [index, setIndex] = useState(still ? last : 0)
  const [cards, setCards] = useState<LiveCards | null>(null)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const beat = film[index]!
  const ended = index === last
  const playing = !still && !!cards && visible && !paused && !held && !ended

  // The cards, once the page is done with what it needed first.
  useEffect(() => {
    let gone = false
    const load = () =>
      void loadLiveCards()
        .then((loaded) => !gone && setCards(loaded))
        // Without them the hero still has its words, its button and the first frame.
        .catch(() => {})
    const start = () =>
      "requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300)
    if (document.readyState === "complete") start()
    else window.addEventListener("load", start, { once: true })
    return () => {
      gone = true
      window.removeEventListener("load", start)
    }
  }, [])

  useEffect(() => {
    if (!stage.current) return
    // It starts with most of the screen in view, so that on a phone nobody arrives half way, and
    // stops when most of it is gone.
    const observer = new IntersectionObserver(
      ([entry]) => setVisible((now) => entry!.intersectionRatio >= (now ? 0.3 : 0.6)),
      { threshold: [0.3, 0.6] }
    )
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setIndex(index + 1), beat.time)
    return () => clearTimeout(timer)
  }, [playing, index, beat])

  useEffect(() => {
    if (beat.live && !still && stage.current) cheer(stage.current)
  }, [beat.live, still])

  // The pointer goes where the beat says, and presses.
  useEffect(() => {
    const hand = pointer.current
    const origin = stage.current?.getBoundingClientRect()
    if (!hand || !origin) return
    hand.style.opacity = playing ? "1" : "0"
    if (!playing) return
    if (index === 0) {
      hand.style.transitionDuration = "0ms"
      hand.style.transform = `translate(${origin.width * 0.82}px, ${origin.height * 0.8}px)`
      return
    }
    const target = beat.at ? stage.current!.querySelector<HTMLElement>(`[data-spot="${beat.at}"]`) : null
    if (!target) return
    if (beat.press) {
      target.animate([{ scale: 1 }, { scale: 0.94 }, { scale: 1 }], { duration: 220, easing: "ease-out" })
      hand.firstElementChild?.animate([{ scale: 1 }, { scale: 0.78 }, { scale: 1 }], { duration: 220 })
      return
    }
    const { left, top, width, height } = target.getBoundingClientRect()
    hand.style.transitionDuration = `${beat.time - 80}ms`
    hand.style.transform = `translate(${left - origin.left + width * 0.55}px, ${top - origin.top + height * 0.6}px)`
  }, [playing, index, beat])

  return {
    stage,
    pointer,
    beat,
    cards,
    cast,
    still,
    playing,
    ended,
    hold: setHeld,
    /** The button under Sora: pause, go on, or from the start. */
    press: useCallback(() => {
      if (ended) {
        setIndex(0)
        setPaused(false)
      } else setPaused((now) => !now)
    }, [ended]),
    pause: useCallback(() => setPaused(true), []),
    goTo: useCallback(
      (step: Step) => {
        setIndex(still ? poseOf(film, step) : firstBeat(film, step))
        setPaused(false)
      },
      [film, still]
    ),
  }
}

export type Film = ReturnType<typeof useFilm>
