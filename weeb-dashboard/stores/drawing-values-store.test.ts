import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
// The store loads it on the first use: here it is there before the first test
import "@weeb/weeb-plugins/plugins/manager"
import {
  loadDrawingValues,
  requestKey,
  resetDrawingValues,
  RETYPE_MS,
  useDrawingValuesStore,
} from "./drawing-values-store"

/** The requests under way, in the order they started; each is answered by hand. */
let calls: { body: any; answer: (followers: number) => void; fail: (error: string) => void }[]

const entry = (plugin = "github") => useDrawingValuesStore.getState().plugins[plugin]!
const config = (username: string, more: object = {}) => ({ enabled: true, username, sections: ["custom"], ...more })
/** The request leaves a moment after it is made: the session is read first. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const made = (count: number) => until(() => expect(calls).toHaveLength(count))
const until = (check: () => void) => vi.waitFor(check, { timeout: 10_000, interval: 5 })

/** The sample comes from the code of the plugins, loaded on the first use. */
const sampleShown = (plugin = "github") => until(() => expect(entry(plugin).values).toHaveProperty("followers"))

beforeEach(() => {
  calls = []
  resetDrawingValues()
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    if (url !== "/api/drawing-values") return Promise.reject(new Error("no network in this test"))
    return new Promise<Response>((resolve) =>
      calls.push({
        body: JSON.parse(String(init!.body)),
        answer: (followers) => resolve(Response.json({ values: { followers } })),
        fail: (error) => resolve(Response.json({ error }, { status: 502 })),
      })
    )
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("the person's values", () => {
  it("are the sample's until theirs arrive", async () => {
    loadDrawingValues("github", config("octocat"))
    expect(entry().status).toBe("loading")
    await sampleShown()
    const sample = entry().values
    expect(entry()).toMatchObject({ status: "loading", theirs: false })

    await until(() => expect(calls).toHaveLength(1))
    calls[0]!.answer(7)
    await until(() => expect(entry().status).toBe("ready"))
    expect(entry()).toMatchObject({ values: { followers: 7 }, theirs: true })
    expect(sample).not.toEqual(entry().values)
  })

  it("stay the sample's when they fail, with the plugin's message", async () => {
    loadDrawingValues("github", config("octocat"))
    await sampleShown()
    const sample = entry().values
    await made(1)
    calls[0]!.fail('GitHub request failed for the "profile" section')
    await until(() => expect(entry().status).toBe("failed"))
    expect(entry()).toMatchObject({ values: sample, problem: 'GitHub request failed for the "profile" section' })

    // Not asked by itself, asked anew when wanted
    loadDrawingValues("github", config("octocat"))
    await settle()
    expect(calls).toHaveLength(1)
    loadDrawingValues("github", config("octocat"), { again: true })
    expect(entry().status).toBe("loading")
    expect(entry().problem).toBeUndefined()
    await made(2)
  })

  it("are asked once for two callers, and not again for what only changes the looks", async () => {
    loadDrawingValues("github", config("octocat"))
    loadDrawingValues("github", config("octocat"))
    loadDrawingValues(
      "github",
      config("octocat", { sections: ["custom", "profile"], sectionConfigs: { profile: { profile_hide_title: true } } })
    )
    await settle()
    expect(calls).toHaveLength(1)
  })

  it("are sent without the drawing and its settings", async () => {
    const sectionConfigs = { custom: { custom_svg: "<svg/>", custom_design: "own" }, activity: { activity_max: 2 } }
    loadDrawingValues(
      "github",
      config("octocat", { sectionConfigs, custom_svg: "<svg/>", custom_fields: { a: 1 }, custom_own_fields: { a: 2 } })
    )
    await made(1)
    expect(calls[0]!.body).toEqual({
      plugin: "github",
      config: config("octocat", { sectionConfigs: { activity: { activity_max: 2 } } }),
    })
  })

  it("are asked again 800 ms after another username, and the late answer of the old one is dropped", async () => {
    loadDrawingValues("github", config("first"))
    await sampleShown()
    vi.useFakeTimers()

    loadDrawingValues("github", config("sec"))
    await vi.advanceTimersByTimeAsync(RETYPE_MS - 1)
    loadDrawingValues("github", config("second"))
    await vi.advanceTimersByTimeAsync(RETYPE_MS - 1)
    expect(calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(calls.map((call) => call.body.config.username)).toEqual(["first", "second"])

    calls[0]!.answer(1)
    await vi.advanceTimersByTimeAsync(0)
    expect(entry()).toMatchObject({ status: "loading", theirs: false })
    calls[1]!.answer(2)
    await vi.waitFor(() => expect(entry().values).toEqual({ followers: 2 }))

    // Back to one that was answered: at once, without asking
    loadDrawingValues("github", config("first"))
    expect(entry()).toMatchObject({ status: "ready", values: { followers: 1 } })
    expect(calls).toHaveLength(2)
  })

  it("are not asked while something required is missing, and go back to the sample", async () => {
    loadDrawingValues("github", config("octocat"))
    await sampleShown()
    await made(1)
    calls[0]!.answer(7)
    await until(() => expect(entry().status).toBe("ready"))

    loadDrawingValues("github", config(""), { missing: true })
    expect(entry()).toMatchObject({ status: "sample", theirs: false })
    expect(entry().values).not.toEqual({ followers: 7 })
    expect(calls).toHaveLength(1)

    vi.useFakeTimers()
    loadDrawingValues("github", config("another"))
    expect(calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(RETYPE_MS)
    expect(calls).toHaveLength(2)
  })

  it("keep what they had while asked again, and another saved key is another account", async () => {
    loadDrawingValues("steam", config(""), { secrets: "key saved on monday" })
    await made(1)
    calls[0]!.answer(7)
    await until(() => expect(entry("steam").status).toBe("ready"))

    loadDrawingValues("steam", config(""), { secrets: "key saved on monday", again: true })
    expect(entry("steam")).toMatchObject({ status: "loading", values: { followers: 7 }, theirs: true })

    loadDrawingValues("steam", config(""), { secrets: "key saved on tuesday" })
    expect(entry("steam")).toMatchObject({ status: "loading", theirs: false })
    expect(entry("steam").values).not.toEqual({ followers: 7 })
  })
})

describe("requestKey", () => {
  it("changes with the account and with what is counted", () => {
    const base = requestKey("github", config("octocat"))
    expect(requestKey("github", config(" octocat "))).toBe(base)
    expect(requestKey("github", config("other"))).not.toBe(base)
    const ignoring = { sectionConfigs: { favorite_languages: { favorite_languages_ignore_languages: ["HTML"] } } }
    expect(requestKey("github", config("octocat", ignoring))).not.toBe(base)
    expect(requestKey("myanimelist", config("octocat"))).not.toBe(base)
  })
})
