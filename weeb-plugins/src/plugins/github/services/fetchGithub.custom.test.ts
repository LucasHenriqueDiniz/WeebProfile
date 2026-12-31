import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"
import type { GithubData } from "../types"

/** A card with only a drawing asks GitHub for what the drawing writes, and nothing else. */

const github = () => PluginManager.getInstance().get("github")!

let asked: string[]

beforeEach(() => {
  asked = []
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const request = input instanceof Request ? input : new Request(String(input), init)
    if (new URL(request.url).pathname !== "/graphql") throw new Error(`unexpected fetch: ${request.url}`)
    const { query } = (await request.json()) as { query: string }
    asked.push(query.match(/query\s+(\w+)/)?.[1] ?? "")
    return Response.json({
      data: {
        user: {
          login: "octocat",
          // Not an address: nothing to download
          avatarUrl: "data:image/png;base64,AAAA",
          createdAt: "2011-01-25T18:44:36Z",
          followers: { totalCount: 4321 },
          following: { totalCount: 9 },
          repositories: { nodes: [{ isPrivate: false, languages: { edges: [] } }] },
        },
      },
    })
  })
  vi.spyOn(console, "log").mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

const card = (svg: string) => ({
  enabled: true,
  username: "octocat",
  sections: ["custom"],
  custom_design: "own",
  custom_svg: `<svg viewBox="0 0 415 100">${svg}</svg>`,
})

const fetchCard = async (svg: string) =>
  (await github().fetchData(card(svg) as never, false, { pat: "ghp_test" })) as unknown as GithubData

describe("GitHub with only a drawing", () => {
  it("asks only for the profile for {{followers}}", async () => {
    const data = await fetchCard("<text>{{followers}}</text>")
    expect(asked).toEqual(["userProfile"])
    expect(data.user.followers).toBe(4321)
  })

  it("asks only for the languages for {{languages.1.percent}}", async () => {
    await fetchCard("<text>{{languages.1.percent}}</text>")
    expect(asked).toHaveLength(1)
    expect(asked[0]).toMatch(/language/i)
  })

  it("does not ask for the profile for the name of a language", async () => {
    await fetchCard("{{#languages 3}}<text>{{name}}</text>{{/languages}}")
    expect(asked).toHaveLength(1)
    expect(asked[0]).toMatch(/language/i)
  })

  it("asks for nothing when the drawing writes no data", async () => {
    await fetchCard("<text>{{$title = hi}}</text>")
    expect(asked).toEqual([])
  })

  it("asks for nothing when the drawing cannot be read", async () => {
    await expect(fetchCard("{{#repeat 2}}")).rejects.toThrow("is never closed")
    expect(asked).toEqual([])
  })
})
