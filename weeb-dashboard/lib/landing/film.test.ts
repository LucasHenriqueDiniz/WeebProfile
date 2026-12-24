import { describe, expect, it } from "vitest"
import { firstBeat, makeFilm, poseOf, type Step } from "./film"

const film = makeFilm(["github", "myanimelist", "duolingo"])
const STEPS: Step[] = [1, 2, 3]

describe("the film of the hero", () => {
  it("goes through the steps in order, never back", () => {
    const steps = film.map((beat) => beat.step)
    expect(steps).toEqual([...steps].sort())
    expect(new Set(steps)).toEqual(new Set(STEPS))
  })

  it("has no line to paste before a card was drawn and saved", () => {
    const saved = film.findIndex((beat) => beat.saved)
    expect(film[saved - 1]).toMatchObject({ scene: "editor", saving: true, drawn: 3 })
    expect(film.slice(0, saved).some((beat) => beat.scene === "github" || beat.live)).toBe(false)
  })

  it("has a frame that shows each step complete, and ends on the last one", () => {
    expect(film[poseOf(film, 1)]).toMatchObject({ scene: "account" })
    expect(film[poseOf(film, 2)]).toMatchObject({ scene: "editor", drawn: 3 })
    expect(poseOf(film, 3)).toBe(film.length - 1)
    expect(film.at(-1)).toMatchObject({ scene: "github", live: true })
    for (const step of STEPS) expect(firstBeat(film, step)).toBeLessThanOrEqual(poseOf(film, step))
  })

  it("is short", () => {
    const seconds = film.reduce((total, beat) => total + beat.time, 0) / 1000
    expect(seconds).toBeLessThan(18)
  })
})
