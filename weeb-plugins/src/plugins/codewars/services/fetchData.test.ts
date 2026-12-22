import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { PluginManager } from "../../manager"
import { fetchCodewarsData } from "./fetchData"
import type { CodewarsConfig, CodewarsData } from "../types"

/**
 * A failed kata request left the card without its completed_kata section, or with no height
 * when that was the only one, and the dashboard published it over the last good card.
 */

const USER = {
  username: "someone",
  honor: 120,
  ranks: { overall: { rank: -4, name: "4 kyu", color: "blue", score: 900 }, languages: {} },
  codeChallenges: { totalAuthored: 0, totalCompleted: 1 },
}
const KATA = { id: "1", name: "Two Sum", slug: "two-sum", completedAt: "2026-01-01", completedLanguages: ["go"] }

let kata: () => Response
/** The kata's own page of the API, the only one that has its rank. */
let kataPage: (id: string, signal?: AbortSignal | null) => Response | Promise<Response>
let asked: string[]

beforeEach(() => {
  asked = []
  kataPage = () => Response.json({ rank: { id: -6, name: "6 kyu", color: "yellow" } })
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const path = new URL(String(input)).pathname
    asked.push(path)
    if (path.endsWith("/code-challenges/completed")) return kata()
    const id = /\/code-challenges\/(.+)$/.exec(path)?.[1]
    return id ? kataPage(id, init?.signal) : Response.json(USER)
  })
})
afterEach(() => vi.restoreAllMocks())

const card = (...sections: string[]) => ({ enabled: true, username: "someone", sections }) as unknown as CodewarsConfig

describe("fetchCodewarsData, completed kata", () => {
  it("fails the card when the section is on and the request fails", async () => {
    kata = () => Response.json({}, { status: 503 })
    await expect(fetchCodewarsData(card("rank_honor", "completed_kata"))).rejects.toThrow(/Codewars.*503/)
  })

  it("fails the card when the answer has no list", async () => {
    kata = () => Response.json({ success: false, reason: "not found" })
    await expect(fetchCodewarsData(card("rank_honor", "completed_kata"))).rejects.toThrow(/no list of completed kata/)
  })

  it("accepts an account that has completed none", async () => {
    kata = () => Response.json({ totalPages: 0, totalItems: 0, data: [] })
    expect((await fetchCodewarsData(card("completed_kata"))).completedKata).toEqual([])
  })

  it("lists the completed kata", async () => {
    kata = () => Response.json({ totalPages: 1, totalItems: 1, data: [KATA] })
    expect((await fetchCodewarsData(card("completed_kata"))).completedKata).toMatchObject([{ name: "Two Sum" }])
  })

  it("does not depend on the kata when no section draws them", async () => {
    kata = () => Response.json({}, { status: 503 })
    const data = await fetchCodewarsData(card("rank_honor", "languages_proficiency"))
    expect(data.honor).toBe(120)
    expect(asked).toEqual(["/api/v1/users/someone"])
  })
})

/**
 * The kyu used to be looked for in the slug ("two-sum"), which never has it, so every kata was
 * "Unknown". The answers are the ones Codewars sent on 22/12/2026.
 */
describe("fetchCodewarsData, difficulty of the kata", () => {
  const list = (count: number) => () =>
    Response.json({
      totalPages: 1,
      totalItems: count,
      data: Array.from({ length: count }, (_, i) => ({ ...KATA, id: `k${i}`, name: `Kata ${i}` })),
    })
  const plugin = () => PluginManager.getInstance().get("codewars")!

  it("shows the kyu of a known kata", async () => {
    // GET /code-challenges/5277c8a221e209d3f6000b56, cut to the fields that matter here
    const VALID_BRACES = {
      id: "5277c8a221e209d3f6000b56",
      name: "Valid Braces",
      slug: "valid-braces",
      rank: { id: -6, name: "6 kyu", color: "yellow" },
    }
    kata = () => Response.json({ totalPages: 1, totalItems: 1, data: [{ ...KATA, ...VALID_BRACES }] })
    kataPage = (id) => (id === VALID_BRACES.id ? Response.json(VALID_BRACES) : new Response(null, { status: 404 }))
    const data = await fetchCodewarsData(card("completed_kata"))
    expect(data.completedKata).toMatchObject([{ name: "Valid Braces", difficulty: "6 kyu" }])
  })

  it.each([
    ["does not answer", () => Promise.reject(new Error("network"))],
    ["answers 503", () => Response.json({}, { status: 503 })],
    ["no longer has the kata", () => Response.json({ success: false }, { status: 404 })],
    ["has no rank for it, a kata in beta", () => Response.json({ rank: { id: null, name: null, color: null } })],
  ])("leaves the kyu out, and keeps the card, when Codewars %s", async (_, answer) => {
    kata = list(2)
    kataPage = (id) => (id === "k0" ? (answer() as Response) : Response.json({ rank: { name: "8 kyu" } }))
    const data = await fetchCodewarsData(card("completed_kata"))
    expect(data.completedKata.map((k) => k.difficulty)).toEqual([undefined, "8 kyu"])

    for (const style of ["default", "terminal"]) {
      const config = { ...card("completed_kata"), style, size: "half" } as never
      const text = renderToStaticMarkup(plugin().render(config, data as CodewarsData & never))
      expect(text).toContain("Kata 0")
      expect(text).toContain("8 kyu")
      expect(text).not.toMatch(/unknown|undefined|null/i)
    }
  })

  // A Worker opens six connections. All 50 went out at once, and the ones in line spent their
  // 8 s waiting for one.
  it("asks for six kata at a time, and keeps each kyu with its kata", async () => {
    let open = 0
    let most = 0
    kata = list(50)
    kataPage = async (id) => {
      most = Math.max(most, ++open)
      await new Promise((resolve) => setTimeout(resolve, Number(id.slice(1)) % 3))
      open--
      return Response.json({ rank: { name: `rank of ${id}` } })
    }
    const config = { ...card("completed_kata"), completed_kata_max: 50 } as never
    const { completedKata } = (await plugin().fetchData(config, false, {})) as never as CodewarsData
    expect(most).toBe(6)
    expect(completedKata).toHaveLength(50)
    expect(completedKata.every((k, i) => k.name === `Kata ${i}` && k.difficulty === `rank of k${i}`)).toBe(true)
  })

  it("gives the kyu of all of them 10 s, and the card goes without the rest", async () => {
    vi.useFakeTimers()
    try {
      kata = list(50)
      kataPage = (id, signal) =>
        id === "k0"
          ? Response.json({ rank: { name: "8 kyu" } })
          : new Promise((_, reject) => signal?.addEventListener("abort", () => reject(new Error("aborted"))))
      const config = { ...card("completed_kata"), completed_kata_max: 50 } as never
      const answer = plugin().fetchData(config, false, {}) as Promise<never>
      let done: CodewarsData | undefined
      void answer.then((data) => (done = data))
      await vi.advanceTimersByTimeAsync(10_000)
      expect(done?.completedKata.map((k) => k.difficulty)).toEqual(["8 kyu", ...Array(49).fill(undefined)])
    } finally {
      vi.useRealTimers()
    }
  })

  it("asks once per kata the card shows, and for no other", async () => {
    kata = list(60)
    const pages = () => asked.filter((path) => /code-challenges\/k\d+$/.test(path)).length

    await plugin().fetchData({ ...card("completed_kata"), completed_kata_max: 3 } as never, false, {})
    expect(pages()).toBe(3)

    asked = []
    await plugin().fetchData({ ...card("completed_kata"), completed_kata_max: 200 } as never, false, {})
    expect(pages()).toBe(50)
  })
})
