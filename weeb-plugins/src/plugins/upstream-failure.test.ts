import { describe, it, expect, vi, afterEach } from "vitest"
import { fetchSteamData } from "./steam/services/fetchData"
import { fetchLyftaData } from "./lyfta/services/fetchData"
import { fetchCodewarsData } from "./codewars/services/fetchData"
import { fetchCodeforcesData } from "./codeforces/services/fetchData"
import { fetchStackOverflowData } from "./stackoverflow/services/fetchData"
import { fetchDuolingoData } from "./duolingo/services/fetchData"
import { fetchWakaTimeData } from "./wakatime/services/fetchData"
import { fetchLeetCodeData } from "./leetcode/services/fetchData"
import { fetchChessData } from "./chess/services/fetchData"
import { fetchListenBrainzData } from "./listenbrainz/services/fetchData"
import { fetchLeagueOfLegendsData } from "./league_of_legends/services/fetchData"

/**
 * A provider failure must reach the generator as a throw. These six used to catch
 * it and return their mock data, which the generator reported as a success
 * (hasErrors=false) and the dashboard published over the user's last good card.
 *
 * Only 4xx statuses here: fetchJson retries 5xx with real delays, and the throw
 * path after the retries is the same one. ListenBrainz asks again after a 429, when the
 * reset header says.
 */
const cases = [
  {
    provider: "Steam",
    run: () => fetchSteamData({ sections: ["statistics"] } as never, false, "app-key", "76561197960287930"),
  },
  { provider: "Lyfta", run: () => fetchLyftaData({ sections: ["statistics"] } as never, false, "user-key") },
  { provider: "Codewars", run: () => fetchCodewarsData({ username: "someone", sections: ["rank_honor"] } as never) },
  {
    provider: "Codeforces",
    run: () => fetchCodeforcesData({ username: "someone", sections: ["rating_rank"] } as never),
  },
  {
    provider: "StackOverflow",
    run: () => fetchStackOverflowData({ userId: "12345", sections: ["reputation"] } as never),
  },
  {
    provider: "Duolingo",
    run: () => fetchDuolingoData({ username: "someone", sections: ["current_streak"] } as never),
  },
  { provider: "WakaTime", run: () => fetchWakaTimeData({ sections: ["time"] }, false, "user-token") },
  { provider: "LeetCode", run: () => fetchLeetCodeData({ username: "someone", sections: ["solved"] } as never) },
  { provider: "Lichess", run: () => fetchChessData({ username: "lichess:someone", sections: ["ratings"] } as never) },
  {
    provider: "Chess.com",
    run: () => fetchChessData({ username: "chess.com:someone", sections: ["ratings"] } as never),
  },
  {
    provider: "ListenBrainz",
    run: () => fetchListenBrainzData({ enabled: true, username: "someone", sections: ["recent_tracks"] }),
  },
  {
    provider: "League of Legends",
    run: () =>
      fetchLeagueOfLegendsData({ riot_id: "Someone#BR1", sections: ["mastery"] } as never, false, {
        apikey: "app-key",
      }),
  },
]

afterEach(() => vi.restoreAllMocks())

describe.each(cases)("$provider fetchData when the provider fails", ({ provider, run }) => {
  it.each([401, 403, 429])(
    "rejects on HTTP %i, naming the provider and status, instead of returning mock data",
    async (status) => {
      vi.spyOn(console, "error").mockImplementation(() => {})
      vi.spyOn(globalThis, "fetch").mockImplementation(
        async () =>
          new Response(JSON.stringify({ error: "nope" }), { status, headers: { "X-RateLimit-Reset-In": "1" } }) as never
      )

      await expect(run()).rejects.toThrow(new RegExp(`${provider}.*${status}`))
    }
  )
})
