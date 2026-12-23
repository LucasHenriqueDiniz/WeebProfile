import { afterEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"

/**
 * A revoked token and one without the right scope need different advice. github_repo sent
 * both to "can't read this repository", so a person with an expired token went after scopes.
 */

function githubAnswers(respond: () => Response) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => respond())
}

const failure = (plugin: string, config: Record<string, unknown>) =>
  PluginManager.getInstance()
    .get(plugin)!
    .fetchData({ enabled: true, ...config } as never, false, { pat: "ghp_x" })
    .then(
      () => "no error",
      (error: Error) => error.message
    )

const repo = (sections: string[]) => failure("github_repo", { sections, owner: "octocat", repo: "hello-world" })

const NO_ACCESS =
  "Your GitHub Classic Token can't read this repository. " +
  "A public repository needs no scopes; a private one needs the 'repo' scope."

afterEach(() => vi.restoreAllMocks())

describe("fetchGithubRepoData with a token GitHub refuses", () => {
  it("says the token was revoked, in the words of the github plugin", async () => {
    githubAnswers(() => Response.json({ message: "Bad credentials" }, { status: 401 }))

    const message = await repo(["banner"])
    expect(message).toContain("401 Bad credentials")
    expect(message).toMatch(/expired or revoked.*GitHub plugin, in the editor of a profile card/)
    expect(message).toBe(await failure("github", { sections: ["profile"], username: "octocat" }))
  })

  it.each([
    ["GraphQL's FORBIDDEN", () => Response.json({ data: null, errors: [{ type: "FORBIDDEN", message: "No" }] })],
    ["a 403", () => Response.json({ message: "You do not have permission" }, { status: 403 })],
  ])("still talks about scopes for %s", async (_name, respond) => {
    githubAnswers(respond)
    expect(await repo(["banner"])).toBe(NO_ACCESS)
  })

  it("still says a repository was not found", async () => {
    githubAnswers(() => Response.json({ data: { repository: null } }))
    expect(await repo(["banner"])).toBe("Repository not found: octocat/hello-world")
  })
})
