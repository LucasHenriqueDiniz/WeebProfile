import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"

/** What Last.fm answered to a key without Pro on 22/12/2026: the reason is only in the body. */
const PRO_REQUIRED = {
  error: 33,
  message: "Pro Required - The owner of this API key must have an active Pro subscription to call this method.",
}

const KEY = "0123456789abcdef"

function answer(status: number, body: unknown) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(body, { status, statusText: "Forbidden" }))
}

const generate = (section: string) =>
  PluginManager.getInstance()
    .get("lastfm")!
    .fetchData({ enabled: true, sections: [section] } as never, false, { apiKey: KEY, username: "rj" } as never)

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe("a request Last.fm refuses", () => {
  it.each(["statistics", "recent_tracks", "top_artists", "top_albums", "top_tracks"])(
    "says the key needs a Pro account (%s)",
    async (section) => {
      answer(403, PRO_REQUIRED)
      await expect(generate(section)).rejects.toThrow(/active Last\.fm Pro subscription/)
    }
  )

  it("says the same when the refusal comes with HTTP 200", async () => {
    answer(200, PRO_REQUIRED)
    await expect(generate("statistics")).rejects.toThrow(/active Last\.fm Pro subscription/)
  })

  it("repeats Last.fm's reason for any other refusal, without the key", async () => {
    answer(403, { error: 10, message: "Invalid API key - You must be granted a valid key by last.fm" })
    const error = await generate("statistics").then(
      () => null,
      (e: Error) => e
    )
    expect(error?.message).toContain("Invalid API key - You must be granted a valid key by last.fm (error 10)")
    expect(error?.message).not.toContain("Pro")
    expect(error?.message).not.toContain(KEY)
  })

  it("keeps the HTTP status text when the body gives no reason", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response("<html></html>", { status: 403, statusText: "Forbidden" })
    )
    await expect(generate("statistics")).rejects.toThrow("API request failed: Forbidden")
  })
})
