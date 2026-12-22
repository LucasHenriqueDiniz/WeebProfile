import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fetchCodewarsData } from "./fetchData"
import type { CodewarsConfig } from "../types"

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
let asked: string[]

beforeEach(() => {
  asked = []
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const path = new URL(String(input)).pathname
    asked.push(path)
    return path.endsWith("/code-challenges/completed") ? kata() : Response.json(USER)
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
