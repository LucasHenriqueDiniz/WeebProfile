import { describe, expect, it } from "vitest"
import { generationErrorLines } from "./generation-error"

const translate = (key: string) => `<${key}>`
const PRO =
  "LastFM Configuration Error: Last.fm only answers API keys whose owner has an active Last.fm Pro subscription."

describe("generationErrorLines", () => {
  it("translates the Last.fm Pro message, as the cron saves it and as the endpoint answers it", () => {
    const text = `Plugin error(s): ${JSON.stringify({ lastfm: PRO })}`
    for (const raw of [text, `[PARTIAL_PLUGIN_FAILURE] ${text}`]) {
      expect(generationErrorLines(raw, translate)).toEqual([{ plugin: "lastfm", message: "<lastfmPro>" }])
    }
  })

  it("keeps the messages it does not know, one line per plugin", () => {
    const raw = `[PARTIAL_PLUGIN_FAILURE] Plugin error(s): ${JSON.stringify({ lastfm: PRO, github: 'Bad "token" {401}' })}`
    expect(generationErrorLines(raw, translate)).toEqual([
      { plugin: "lastfm", message: "<lastfmPro>" },
      { plugin: "github", message: 'Bad "token" {401}' },
    ])
  })

  it("shows any other failure without the code in front", () => {
    expect(generationErrorLines("[TIMEOUT] The generator did not answer", translate)).toEqual([
      { plugin: null, message: "The generator did not answer" },
    ])
    expect(generationErrorLines("Plugin error(s): not json", translate)).toEqual([
      { plugin: null, message: "Plugin error(s): not json" },
    ])
  })
})
