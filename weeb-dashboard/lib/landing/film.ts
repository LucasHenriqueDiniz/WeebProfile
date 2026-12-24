import type { LiveCardId } from "./live-cards"

/** The three things there are to do, in the order they happen: account, panel, README. */
export type Step = 1 | 2 | 3
export type Scene = "account" | "editor" | "github"
/** What Sora says (`landing.hero.film.says.*`). */
export type Line = "account" | "pick" | "draws" | "save" | "saved" | "paste" | "done"

/** One moment of the film: everything on screen follows from it, so it can stop at any of them. */
export interface Beat {
  time: number
  step: Step
  scene: Scene
  line: Line
  /** Where the pointer goes in this beat (`data-spot`). Without it, it stays where it is. */
  at?: string
  press?: boolean
  signingIn?: boolean
  /** Plugins pressed in the editor, and how many of them are already drawn on the card. */
  picked: number
  drawn: number
  flying?: LiveCardId
  saving?: boolean
  /** The card exists: only now it has a line to paste. */
  saved?: boolean
  /** The README is on the page, with the card where the line was. */
  live?: boolean
  /** The whole of its step in one frame: where the film stops for who asked for less motion. */
  pose?: boolean
}

/** How long a sticker takes from the list to the card. */
export const FLIGHT = 600

/**
 * The film at the top of the home: what a person does with the product, in order. They sign up,
 * build the card in the panel, save it, and only then there is a line for the README.
 */
export function makeFilm(picks: readonly LiveCardId[]): Beat[] {
  const film: Beat[] = []
  let now: Omit<Beat, "time"> = { step: 1, scene: "account", line: "account", picked: 0, drawn: 0 }
  const beat = (time: number, change: Partial<Beat> = {}) => {
    now = { ...now, at: undefined, press: undefined, pose: undefined, ...change }
    film.push({ ...now, time })
  }

  beat(900, { pose: true })
  beat(800, { at: "signup" })
  beat(180, { at: "signup", press: true })
  beat(600, { signingIn: true })

  beat(600, { step: 2, scene: "editor", line: "pick", signingIn: undefined })
  picks.forEach((id, index) => {
    const first = index === 0
    beat(first ? 800 : 480, { at: id })
    beat(180, { at: id, press: true })
    beat(FLIGHT, { picked: index + 1, flying: id })
    beat(first ? 1300 : 850, { drawn: index + 1, line: "draws" })
  })
  beat(750, { at: "save", line: "save", flying: undefined, pose: true })
  beat(180, { at: "save", press: true })
  beat(700, { saving: true })
  beat(1700, { step: 3, line: "saved", saving: undefined, saved: true })

  beat(1100, { scene: "github", line: "paste" })
  beat(650, { at: "commit" })
  beat(180, { at: "commit", press: true })
  beat(0, { live: true, line: "done", pose: true })
  return film
}

export const firstBeat = (film: readonly Beat[], step: Step) => film.findIndex((beat) => beat.step === step)
export const poseOf = (film: readonly Beat[], step: Step) => film.findIndex((beat) => beat.step === step && !!beat.pose)
