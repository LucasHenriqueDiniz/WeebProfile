// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useStoredTiles } from "./useStoredTiles"

const { tiles } = vi.hoisted(() => ({ tiles: vi.fn() }))
vi.mock("@/lib/api", () => ({ svgApi: { tiles } }))

let root: Root
let seen: ReturnType<typeof useStoredTiles>

function Card({ id, at }: { id: string | null; at: string }) {
  seen = useStoredTiles(id, at)
  return null
}
const show = (id: string | null, at = "monday") => act(async () => root.render(<Card id={id} at={at} />))

/** The server's answers, in the order they were asked for, given by hand. */
let answers: Array<{ give: (stored: object) => void; fail: () => void }>

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  answers = []
  tiles.mockReset()
  tiles.mockImplementation(
    () => new Promise((give, fail) => void answers.push({ give, fail: () => fail(new Error("offline")) }))
  )
  root = createRoot(document.createElement("div"))
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
})

it("waits for the first answer, and again after each generation, showing the last one meanwhile", async () => {
  await show("one")
  expect(seen).toMatchObject({ narrow: false, waiting: true })
  await act(async () => answers[0]!.give({ tiles: [], narrow: true }))
  expect(seen).toMatchObject({ narrow: true, waiting: false })

  await show("one", "tuesday")
  expect(seen).toMatchObject({ narrow: true, waiting: true })
  await act(async () => answers[1]!.give({ tiles: [], narrow: false }))
  expect(seen).toMatchObject({ narrow: false, waiting: false })
})

it("does not wait for no card", async () => {
  await show(null)
  expect(seen).toMatchObject({ tiles: [], narrow: false, waiting: false })
  expect(tiles).not.toHaveBeenCalled()
})

describe("a server that does not answer", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())
  const later = (ms: number) => act(async () => void vi.advanceTimersByTime(ms))

  it("is asked again, so that the code is not copied as it was before", async () => {
    await show("one")
    await act(async () => answers[0]!.fail())
    expect(seen).toMatchObject({ narrow: false, waiting: true })
    await later(1_000)
    expect(answers).toHaveLength(2)
    await act(async () => answers[1]!.give({ tiles: [], narrow: true }))
    expect(seen).toMatchObject({ narrow: true, waiting: false })
  })

  it("is waited for three times, and then no link is shown: which image has which is not known", async () => {
    await show("one")
    await act(async () => answers[0]!.give({ tiles: [{ href: "https://a.dev/" }], narrow: true }))
    await show("one", "tuesday")
    for (const [at, pause] of [1_000, 2_000, 0].entries()) {
      expect(seen).toMatchObject({ tiles: [{}], waiting: true })
      await act(async () => answers[at + 1]!.fail())
      await later(pause)
    }
    expect(seen).toEqual({ tiles: [], narrow: true, waiting: false })
    await later(60_000)
    expect(answers).toHaveLength(4)
  })

  it("is not asked again for a card that left the screen", async () => {
    await show("one")
    await act(async () => answers[0]!.fail())
    await show("two")
    await later(60_000)
    expect(tiles.mock.calls).toEqual([["one"], ["two"]])
  })
})

it("shows nothing of another card", async () => {
  await show("one")
  await act(async () => answers[0]!.give({ tiles: [], narrow: true }))
  await show("two")
  expect(seen).toMatchObject({ narrow: false, waiting: true })
})
