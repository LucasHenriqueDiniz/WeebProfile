import { afterEach, describe, expect, it, vi } from "vitest"
import { withAppCredentials } from "../db/app-credentials"
import type { SvgConfig } from "../types/index"
import { renderPlugins } from "./react-renderer"

/** The whole path of a League card: the Worker's key, the renderer, the plugin, Riot. */
function stubRiot() {
  const calls: Array<{ url: URL; token: string | undefined }> = []
  vi.stubGlobal("fetch", async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    calls.push({ url, token: (init?.headers as Record<string, string> | undefined)?.["X-Riot-Token"] })
    const path = url.pathname
    if (path === "/api/versions.json") return Response.json(["16.24.1"])
    if (path.endsWith("champion.json"))
      return Response.json({ data: { Ahri: { key: "103", id: "Ahri", name: "Ahri" } } })
    if (path.includes("/accounts/")) return Response.json({ puuid: "p", gameName: "Poro Snacks", tagLine: "BR1" })
    if (path.includes("/champion-mastery/")) {
      return Response.json([{ championId: 103, championLevel: 28, championPoints: 412000 }])
    }
    return new Response(null, { status: 404 })
  })
  return calls
}

const render = (plugin: Record<string, unknown>) =>
  renderPlugins({
    style: "default",
    size: "half",
    plugins: { league_of_legends: { enabled: true, sections: ["mastery"], region: "br1", ...plugin } },
    essentialConfigs: withAppCredentials({}, { RIOT_API_KEY: "RGAPI-app-key" }),
  } as unknown as SvgConfig)

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const account = (calls: ReturnType<typeof stubRiot>) => calls.find((c) => c.url.pathname.includes("/accounts/"))

describe("a League of Legends card", () => {
  it("asks Riot with the application's key in X-Riot-Token", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    const calls = stubRiot()
    const { pluginsErrors } = await render({ riot_id: "Poro Snacks#BR1" })
    expect(pluginsErrors).toEqual({})
    expect(account(calls)?.token).toBe("RGAPI-app-key")
  })

  // The form saves "" for the section's Riot ID as soon as another option of it changes.
  it.each([
    ["empty", ""],
    ["another", "Someone Else#NA1"],
  ])("reads the account's Riot ID when the section's is %s", async (_, typed) => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    const calls = stubRiot()
    const { pluginsErrors } = await render({
      riot_id: "Poro Snacks#BR1",
      sectionConfigs: { ranked: { riot_id: typed } },
    })
    expect(pluginsErrors).toEqual({})
    expect(account(calls)?.url.pathname).toBe("/riot/account/v1/accounts/by-riot-id/Poro%20Snacks/BR1")
  })
})
