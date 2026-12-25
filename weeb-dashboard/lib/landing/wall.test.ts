import { describe, expect, it } from "vitest"
import { isSuspended } from "@/lib/plugins/suspended"
import liveCards from "./live-cards.json"
import { FRAME, GAP, landed, turned, WALL, wallShape, type OnWall } from "./wall"
import wallCards from "./wall-cards.json"

const examples: Record<string, { width: number; height: number }> = { ...liveCards, ...wallCards }
const SCREENS = [
  [544, 704],
  [826, 586],
  [826, 704],
  [900, 836],
  [1380, 1016],
  [2020, 1376],
] as const

describe("the wall of cards of the sign-in page", () => {
  it("holds the place of each example at the size it has", () => {
    for (const [id, height] of Object.entries(WALL)) expect(examples[id], id).toMatchObject({ width: 415, height })
  })

  it("does not show a plugin that cannot draw a card now", () => {
    expect(Object.keys(WALL).filter(isSuspended)).toEqual([])
  })

  it.each(SCREENS)("has every column longer than what is seen of it, by a card, at %ix%i", (width, height) => {
    const { size, lines } = wallShape(width, height, false)
    expect(lines.length * (size + GAP)).toBeGreaterThanOrEqual(width)
    for (const ring of lines) {
      const heights = ring.map(({ id }) => (WALL[id] * (size - FRAME.width)) / 415 + FRAME.height + GAP)
      const total = heights.reduce((sum, one) => sum + one, 0)
      expect(total - Math.max(...heights)).toBeGreaterThanOrEqual(height)
      expect(new Set(ring.map(({ key }) => key)).size).toBe(ring.length)
    }
  })

  it("is one strip of low cards on a phone, longer than the screen", () => {
    const { size, lines } = wallShape(390, 140, true)
    expect(lines).toHaveLength(1)
    expect((lines[0]!.length - 1) * (size + GAP)).toBeGreaterThan(390)
    for (const { id } of lines[0]!) expect(WALL[id]).toBeLessThan(190)
  })

  it("moves one line at a time, each in its turn", () => {
    const after = (turn: number) => [0, 1, 2].map((line) => landed(turn, line, 3))
    expect([0, 1, 2, 3, 4].map(after)).toEqual([
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [2, 1, 1],
    ])
  })

  it("brings in the card that was last, and goes round", () => {
    const ring: OnWall[] = ["github", "chess", "steam"]
    expect(turned(ring, 0)).toEqual(ring)
    expect(turned(ring, 1)).toEqual(["steam", "github", "chess"])
    expect(turned(ring, 3)).toEqual(ring)
  })
})
