import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { PluginManager } from "../../manager"
import type { GithubData } from "../types"

/**
 * GitHub answers `name: null` for an account that never filled in a display name: 20 of
 * 100 accounts with 5 to 15 followers on 22/12/2026. The profile refused them all.
 */

const github = () => PluginManager.getInstance().get("github")!

const user = (fields: Record<string, unknown>) => ({
  name: "Octo Cat",
  login: "octocat",
  avatarUrl: "data:image/png;base64,AAAA",
  createdAt: "2020-01-01T00:00:00Z",
  followers: { totalCount: 5 },
  following: { totalCount: 2 },
  repositories: { totalCount: 2, nodes: [] },
  contributionsCollection: { contributionCalendar: { totalContributions: 10, weeks: [] } },
  repositoriesContributedTo: { totalCount: 3 },
  ...fields,
})

const card = (style: string) => ({ enabled: true, username: "octocat", sections: ["profile"], style, size: "half" })

async function fetchProfile(fields: Record<string, unknown>) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ data: { user: user(fields) } }))
  return (await github().fetchData(card("default") as never, false, { pat: "x" })) as unknown as GithubData
}

const drawn = (style: string, data: GithubData) =>
  renderToStaticMarkup(github().render(card(style) as never, data as never))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe("github profile of an account without a display name", () => {
  it.each([null, ""])("shows the username in its place (name: %j)", async (name) => {
    const data = await fetchProfile({ name })
    expect(data.user.name).toBe("octocat")
    expect(drawn("default", data)).toContain("octocat @octocat")
    expect(drawn("terminal", data)).toContain("@octocat")
  })

  it("keeps the display name when there is one", async () => {
    expect(drawn("default", await fetchProfile({}))).toContain("Octo Cat @octocat")
  })

  it("still refuses an answer without the login", async () => {
    await expect(fetchProfile({ login: undefined })).rejects.toThrow("Missing required user data")
  })
})
