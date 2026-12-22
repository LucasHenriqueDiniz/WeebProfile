import { afterEach, describe, expect, it, vi } from "vitest"
import { fetchSteamData } from "./fetchData"
import type { SteamConfig } from "../types"

/**
 * Steam says "you may not see this" and "no such account" with a 200. Both were read as an
 * account with no games, and the card went out with "0 games in library" and "0m".
 */

const PLAYER = { steamid: "76561198000000000", personaname: "someone" }

function steamAnswers({ players = [PLAYER], owned }: { players?: unknown[]; owned: Record<string, unknown> }) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes("GetPlayerSummaries")) return Response.json({ response: { players } })
    if (url.includes("GetOwnedGames")) return Response.json({ response: owned })
    if (url.includes("GetRecentlyPlayedGames")) return Response.json({ response: {} })
    return new Response(null, { status: 404 })
  })
}

const fetchCard = () =>
  fetchSteamData({ enabled: true, sections: ["statistics"] } as SteamConfig, false, "key", "76561198000000000")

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

  it("says the account was not found when Steam knows no such ID", async () => {
    steamAnswers({ players: [], owned: {} })
    await expect(fetchCard()).rejects.toThrow("Steam account not found")
  })
})
