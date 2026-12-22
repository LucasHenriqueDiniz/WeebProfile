import { afterEach, describe, expect, it, vi } from "vitest"
import { fetchSteamData } from "./fetchData"
import type { SteamConfig } from "../types"

/**
 * Steam says "you may not see this" and "no such account" with a 200. Both were read as an
 * account with no games, and the card went out with "0 games in library" and "0m".
 */

const PLAYER = { steamid: "76561198000000000", personaname: "someone" }

interface Answers {
  players?: unknown[]
  owned: Record<string, unknown>
  recentStatus?: number
}

function steamAnswers({ players = [PLAYER], owned, recentStatus = 200 }: Answers) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes("GetPlayerSummaries")) return Response.json({ response: { players } })
    if (url.includes("GetOwnedGames")) return Response.json({ response: owned })
    if (url.includes("GetRecentlyPlayedGames")) return Response.json({ response: {} }, { status: recentStatus })
    return new Response(null, { status: 404 })
  })
}

const fetchCard = (section = "statistics") =>
  fetchSteamData({ enabled: true, sections: [section] } as SteamConfig, false, "key", "76561198000000000")

afterEach(() => vi.restoreAllMocks())

describe("fetchSteamData", () => {
  it("names the Steam option to change when the game details are private", async () => {
    steamAnswers({ owned: {} })
    await expect(fetchCard()).rejects.toThrow(/private.*Privacy Settings.*"Game details"/)
  })

  it("draws a public account with no games", async () => {
    steamAnswers({ owned: { game_count: 0 } })
    const data = await fetchCard()
    expect(data.playerSummary?.personaname).toBe("someone")
    expect(data.statistics).toMatchObject({ totalGames: 0, totalPlaytime: 0 })
  })

  it("draws a public account with games", async () => {
    steamAnswers({ owned: { game_count: 1, games: [{ appid: 10, name: "A", playtime_forever: 90 }] } })
    expect((await fetchCard()).statistics).toMatchObject({ totalGames: 1, totalPlaytime: 90, favoriteGame: "A" })
  })

  it("fails the sections of the last two weeks, and only them, when that request fails", async () => {
    steamAnswers({
      owned: { game_count: 1, games: [{ appid: 10, name: "A", playtime_forever: 90 }] },
      recentStatus: 429,
    })
    await expect(fetchCard("statistics")).rejects.toThrow("recently played games: HTTP 429")
    await expect(fetchCard("recent_games")).rejects.toThrow("recently played games: HTTP 429")
    expect((await fetchCard("top_games")).games).toHaveLength(1)
  })

  it("says the account was not found when Steam knows no such ID", async () => {
    steamAnswers({ players: [], owned: {} })
    await expect(fetchCard()).rejects.toThrow("Steam account not found")
  })
})
