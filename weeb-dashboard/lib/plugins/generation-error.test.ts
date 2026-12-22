import { describe, expect, it } from "vitest"
import { generationErrorText } from "./generation-error"

const TEXTS: Record<string, string> = {
  "plugins.lastfm.displayName": "LastFM",
  "plugins.github.displayName": "GitHub",
  "generationErrors.lastfmPro": "A chave precisa ser de uma conta Pro.",
}
const t = (key: string, options?: { defaultValue: string }) => TEXTS[key] ?? options?.defaultValue ?? key

const PRO =
  "LastFM Configuration Error: Last.fm only answers API keys whose owner has an active Last.fm Pro subscription."
const failed = (errors: Record<string, string>) => `Plugin error(s): ${JSON.stringify(errors)}`

describe("generationErrorText", () => {
  it("translates the Last.fm Pro message, as the endpoint answers it and as the cron saves it", () => {
    for (const raw of [failed({ lastfm: PRO }), `[PARTIAL_PLUGIN_FAILURE] ${failed({ lastfm: PRO })}`]) {
      expect(generationErrorText(raw, t)).toBe("LastFM: A chave precisa ser de uma conta Pro.")
    }
  })

  it("keeps a message it does not know, one line per plugin, each with the plugin's name", () => {
    expect(generationErrorText(failed({ lastfm: PRO, github: 'Bad "token" {401}', novo: "x" }), t)).toBe(
      'LastFM: A chave precisa ser de uma conta Pro.\nGitHub: Bad "token" {401}\nnovo: x'
    )
  })

  it("shows any other failure without the code in front", () => {
    expect(generationErrorText("[EMPTY_CARD] The card came out empty", t)).toBe("The card came out empty")
    expect(generationErrorText("Plugin error(s): not json", t)).toBe("Plugin error(s): not json")
  })
})
