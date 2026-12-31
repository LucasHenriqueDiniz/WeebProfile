import { afterEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "@weeb/weeb-plugins/plugins/manager"
import { generationErrorNeedsEdit, generationErrorText, knownErrorText } from "./generation-error"

const TEXTS: Record<string, string> = {
  "plugins.lastfm.displayName": "LastFM",
  "plugins.github.displayName": "GitHub",
  "plugins.github_repo.displayName": "GitHub Repository",
  "generationErrors.lastfmPro": "A chave precisa ser de uma conta Pro.",
  "generationErrors.githubToken": "O GitHub recusou o token.",
  "generationErrors.githubRepoToken": "O GitHub recusou o token. Remova o antigo.",
  "generationErrors.githubStargazers": "O GitHub só mostra quem deu estrela a quem administra o repositório.",
  "generationErrors.myanimelistRefused": "O MyAnimeList recusou o pedido.",
  "generationErrors.myanimelistFavorites": "Desligue as seções de favoritos.",
  "generationErrors.myanimelistPrivate": "A lista é privada.",
  "generationErrors.emptyCard": "O card saiu vazio.",
}
const t = (key: string, options?: { defaultValue: string }) => TEXTS[key] ?? options?.defaultValue ?? key

const PRO =
  "LastFM Configuration Error: Last.fm only answers API keys whose owner has an active Last.fm Pro subscription."
const failed = (errors: Record<string, string>) => `Plugin error(s): ${JSON.stringify(errors)}`

afterEach(() => vi.restoreAllMocks())

describe("generationErrorText", () => {
  it("translates the Last.fm Pro message, as the endpoint answers it and as the cron saves it", () => {
    for (const raw of [failed({ lastfm: PRO }), `[PARTIAL_PLUGIN_FAILURE] ${failed({ lastfm: PRO })}`]) {
      expect(generationErrorText(raw, t)).toBe("LastFM: A chave precisa ser de uma conta Pro.")
    }
  })

  it("translates the other failures a person can meet, each only for its own plugin", () => {
    const github = "GitHub rejected the token (401 Bad credentials): it is invalid, expired or revoked."
    expect(
      generationErrorText(
        failed({ github, myanimelist: "Jikan Edge returned refreshFailed data", codewars: "refreshFailed" }),
        t
      )
    ).toBe("GitHub: O GitHub recusou o token.\nmyanimelist: O MyAnimeList recusou o pedido.\ncodewars: refreshFailed")
    expect(
      generationErrorText("[EMPTY_CARD] The card came out empty: none of its sections had anything to show.", t)
    ).toBe("O card saiu vazio.")
  })

  it("says that a list is private, on a card and by itself, as the editor asks", () => {
    const message =
      "GET https://jikan-edge/v1/users/someone/statistics HTTP 403 PRIVATE_PROFILE: This user's list is private"
    expect(generationErrorText(failed({ myanimelist: message }), t)).toBe("myanimelist: A lista é privada.")
    expect(knownErrorText("myanimelist", message, t)).toBe("A lista é privada.")
    expect(knownErrorText("github", message, t)).toBeNull()
    expect(knownErrorText("myanimelist", "Something else", t)).toBeNull()
  })

  // The plugins' own message, not a copy: a change of words there would lose the translation
  it.each([
    ["github", "GitHub: O GitHub recusou o token.", { sections: ["profile"], username: "octocat" }],
    [
      "github_repo",
      "GitHub Repository: O GitHub recusou o token. Remova o antigo.",
      { sections: ["banner"], owner: "octocat", repo: "hello-world" },
    ],
  ])("translates a revoked token as %s reports it", async (plugin, text, config) => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ message: "Bad credentials" }, { status: 401 })
    )
    const message = await PluginManager.getInstance()
      .get(plugin)!
      .fetchData({ enabled: true, ...config } as never, false, { pat: "ghp_revoked" })
      .then(
        () => "no error",
        (error: Error) => error.message
      )
    expect(generationErrorText(failed({ [plugin]: message }), t)).toBe(text)
  })

  // The text of processPeopleData (weeb-plugins, github), as it comes out of the generator
  it("translates why People has no list for a repository of someone else", () => {
    const github =
      'GitHub request failed for the "people" section: GitHub only lists who starred a repository to an account that administers it, and the account of your token does not administer this one.'
    expect(generationErrorText(failed({ github }), t)).toBe(
      "GitHub: O GitHub só mostra quem deu estrela a quem administra o repositório."
    )
    expect(generationErrorNeedsEdit(failed({ github }))).toBe(true)
  })

  it("keeps a message it does not know, one line per plugin, each with the plugin's name", () => {
    expect(generationErrorText(failed({ lastfm: PRO, github: 'Bad "token" {401}', novo: "x" }), t)).toBe(
      'LastFM: A chave precisa ser de uma conta Pro.\nGitHub: Bad "token" {401}\nnovo: x'
    )
  })

  // The text jikan-edge's client writes for a profile it has no copy of (api-client.ts).
  const refused = (resource: string) =>
    `GET https://jikan-edge.example/v1/users/someone/${resource} HTTP 502 UPSTREAM_SUSPICIOUS: bot challenge; requestId=-`

  it("asks to turn the MyAnimeList favorites off when they are what was refused", () => {
    const favorites = failed({ myanimelist: refused("favorites") })
    expect(generationErrorText(favorites, t)).toBe("myanimelist: Desligue as seções de favoritos.")
    expect(generationErrorNeedsEdit(`[PARTIAL_PLUGIN_FAILURE] ${favorites}`)).toBe(true)

    const statistics = failed({ myanimelist: refused("statistics") })
    expect(generationErrorText(statistics, t)).toBe("myanimelist: O MyAnimeList recusou o pedido.")
    expect(generationErrorNeedsEdit(statistics)).toBe(false)
  })

  it("shows any other failure without the code in front", () => {
    expect(generationErrorText("[TIMEOUT] The generator did not answer", t)).toBe("The generator did not answer")
    expect(generationErrorText('[HTTP_502] Bad gateway | Details: {"a":"[1]"}', t)).toBe("Bad gateway")
    expect(generationErrorText("Plugin error(s): not json", t)).toBe("Plugin error(s): not json")
  })
})
