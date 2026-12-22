import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"
import type { StackOverflowData } from "../types"

/**
 * The plugin read `tag_name` and the scores from `/users/{id}/tags`, which sends neither, so
 * every card with the tags section failed on `undefined.toLowerCase()`. Both answers below are
 * what the API sent on 22/12/2026 for user 22656.
 */

const TOP_TAGS = [
  {
    user_id: 22656,
    answer_count: 19992,
    answer_score: 269953,
    question_count: 23,
    question_score: 2687,
    tag_name: "c#",
  },
  {
    user_id: 22656,
    answer_count: 10585,
    answer_score: 159726,
    question_count: 1,
    question_score: 26,
    tag_name: "java",
  },
]
const TAGS = [
  { has_synonyms: true, user_id: 22656, is_moderator_only: false, is_required: false, count: 20084, name: "c#" },
]
const USER = { user_id: 22656, reputation: 10, badge_counts: { bronze: 1, silver: 0, gold: 0 } }

const plugin = () => PluginManager.getInstance().get("stackoverflow")!
const card = (style = "default") =>
  ({ enabled: true, userId: "22656", sections: ["tags_expertise"], style, size: "half" }) as never

let asked: URL[]

beforeEach(() => {
  asked = []
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input))
    asked.push(url)
    if (url.pathname.endsWith("/top-tags")) return Response.json({ items: TOP_TAGS, has_more: true })
    if (url.pathname.endsWith("/tags")) return Response.json({ items: TAGS, has_more: true })
    return Response.json({ items: [USER], has_more: false })
  })
})
afterEach(() => vi.restoreAllMocks())

describe("Stack Overflow tags expertise", () => {
  it.each(["default", "terminal"])(
    "draws the tags the API ranks, with their scores, in the %s style",
    async (style) => {
      const data = await plugin().fetchData(card(style), false, {})
      const text = renderToStaticMarkup(plugin().render(card(style), data)).replace(/<[^>]+>/g, " ")
      expect(text).toMatch(/C#.*272\.6K.*score.*Java.*159\.8K.*score/)
    }
  )

  it("asks /top-tags, which has a single order", async () => {
    await plugin().fetchData(card(), false, {})
    const tags = asked.find((url) => url.pathname.includes("tags"))!
    expect(tags.pathname).toBe("/2.3/users/22656/top-tags")
    expect([...tags.searchParams.keys()].sort()).toEqual(["page", "pagesize", "site"])
  })

  // It always asked for 10, and the option goes up to 20
  it.each([
    [undefined, "5"],
    [10, "10"],
    [20, "20"],
    [500, "20"],
  ])("asks for as many tags as the card shows: %s", async (tags_expertise_max, pagesize) => {
    await plugin().fetchData({ ...(card() as object), tags_expertise_max } as never, false, {})
    const tags = asked.find((url) => url.pathname.includes("tags"))!
    expect(tags.searchParams.get("pagesize")).toBe(pagesize)
  })

  it("draws the mock through the same code", async () => {
    const data = (await plugin().fetchData(card(), true)) as unknown as StackOverflowData
    expect(data.topTags[1]).toEqual({ name: "flex-lexer", score: 83 })
  })
})
