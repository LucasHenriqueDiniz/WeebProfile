import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"
import type { GithubData } from "../types"

/**
 * What a failed GitHub request costs a card. A section that cannot be fetched fails the
 * plugin, and the dashboard keeps the previous card. Most sections used to come back empty
 * instead: the card was published with "0 contributions", or with no height at all.
 *
 * The other half matters as much: an account with nothing to show, a repository that is
 * gone and a repository the token may not read must not keep a card from updating. The error
 * answers below are the ones GitHub gives (read 22/12/2026), paths included.
 */

const plugin = () => PluginManager.getInstance().get("github")!

/** Every section but code_habits, which reports its failures as warnings. */
const SECTIONS = [
  "profile",
  "favorite_languages",
  "activity",
  "starred_repositories",
  "top_repositories",
  "introduction",
  "sponsorships",
  "sponsors",
  "calendar",
  "isocalendar",
  "recent_activity",
  "people",
  "gists",
  "notable_contributions",
  "repository_contributors",
  "featured_repositories",
  "repositories",
  "favorite_license",
  "star_lists",
  "followup",
  "lines",
]

const OPTIONS = { repository_contributors_repository: "acme/app", featured_repositories_urls: "acme/app" }

async function fetchCard(sections: string[], extra: Record<string, unknown> = {}) {
  const config = { enabled: true, username: "octocat", sections, ...OPTIONS, ...extra }
  return (await plugin().fetchData(config as never, false, { pat: "ghp_test" })) as unknown as GithubData
}

type Answer = (variables: Record<string, any>) => unknown
/** GraphQL answers by operation, REST answers by path. A Response goes out as it is. */
type Answers = Record<string, Answer>

function fakeGithub(answers: Answers, otherwise?: () => Response | Promise<Response>) {
  const asked: string[] = []
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const request = input instanceof Request ? input : new Request(String(input), init)
    const url = new URL(request.url)
    let key = url.pathname
    let variables: Record<string, any> = Object.fromEntries(url.searchParams)
    if (key === "/graphql") {
      const body = (await request.json()) as { query: string; variables?: Record<string, any> }
      key = body.query.match(/query\s+(\w+)/)?.[1] ?? ""
      variables = body.variables ?? {}
    }
    asked.push(key)
    const answer = answers[key]
    if (!answer) {
      if (otherwise) return otherwise()
      throw new Error(`unexpected request: ${key}`)
    }
    const result = answer(variables)
    return result instanceof Response ? result : Response.json(result)
  })
  return asked
}

const everythingAnswers = (respond: () => Response | Promise<Response>) => fakeGithub({}, respond)

const error = (type: string, path: Array<string | number>, message = "denied") => ({ type, path, message })
const SAML = "Resource protected by organization SAML enforcement. You must grant your token access."

const repository = (name: string) => ({
  isPrivate: false,
  name,
  nameWithOwner: `acme/${name}`,
  description: null,
  url: `https://github.com/acme/${name}`,
  createdAt: "2026-01-01T00:00:00Z",
  stargazerCount: 3,
  forkCount: 0,
  primaryLanguage: null,
  updatedAt: "2026-11-01T00:00:00Z",
})

const person = (login: string) => ({ login, name: null, avatarUrl: `https://avatars.test/${login}.png` })

const calendar = (contributions: number) => ({
  contributionCalendar: {
    totalContributions: contributions,
    weeks: [{ contributionDays: [{ color: "#0", contributionCount: contributions, date: "2026-01-01", weekday: 4 }] }],
  },
})

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe("a GitHub request that fails refuses the card", () => {
  it.each(SECTIONS)("%s: revoked token (401)", async (section) => {
    everythingAnswers(() => Response.json({ message: "Bad credentials" }, { status: 401 }))
    await expect(fetchCard([section])).rejects.toThrow(/rejected the token.*revoked/)
  })

  it.each(SECTIONS)("%s: GitHub down (502), naming the status and not the page it sent", async (section) => {
    const page = "<html><body><h1>Unicorn!</h1></body></html>"
    everythingAnswers(() => new Response(page, { status: 502, headers: { "content-type": "text/html" } }))
    const failure = await fetchCard([section]).then(
      () => "accepted",
      (e: Error) => e.message
    )
    expect(failure).toBe(`GitHub request failed for the "${section}" section: HTTP 502`)
  })

  it.each(SECTIONS)("%s: rate limit (403)", async (section) => {
    everythingAnswers(() => Response.json({ message: "API rate limit exceeded for user ID 1." }, { status: 403 }))
    await expect(fetchCard([section])).rejects.toThrow("HTTP 403 (rate limit exceeded)")
  })

  it.each(SECTIONS)("%s: no answer in time", async (section) => {
    everythingAnswers(() => Promise.reject(new DOMException("The operation timed out.", "TimeoutError")))
    await expect(fetchCard([section])).rejects.toThrow("The operation timed out.")
  })

  it.each(SECTIONS)("%s: token without the permission, naming the section", async (section) => {
    const message = "Resource not accessible by personal access token"
    const refused = () => Response.json({ message }, { status: 403 })
    fakeGithub(
      {
        "/users/octocat/events/public": refused,
        "/users/octocat/gists": refused,
        "/repos/acme/app/contributors": refused,
      },
      () => Response.json({ data: null, errors: [{ type: "FORBIDDEN", message }] })
    )
    await expect(fetchCard([section])).rejects.toThrow(`The "${section}" section needs`)
  })

  it("refuses the card when one section of several fails", async () => {
    fakeGithub({ userCalendar: () => ({ data: { user: { contributionsCollection: calendar(4) } } }) }, () =>
      Response.json({ message: "Server Error" }, { status: 502 })
    )
    await expect(fetchCard(["calendar"])).resolves.toMatchObject({ calendar: { totalContributions: 4 } })
    await expect(fetchCard(["calendar", "people"])).rejects.toThrow('"people"')
  })

  it("refuses a calendar of several years when one of them fails, instead of leaving it out", async () => {
    const thisYear = new Date().getFullYear()
    fakeGithub({
      userCalendar: ({ from }) =>
        from.startsWith(String(thisYear - 1))
          ? { data: null, errors: [{ message: "Something went wrong while executing your query." }] }
          : { data: { user: { contributionsCollection: calendar(4) } } },
    })
    const options = { calendar_year_mode: "full", calendar_full_max_years: 3 }
    await expect(fetchCard(["calendar"], options)).rejects.toThrow("Something went wrong")
  })

  it("refuses the activity when a later page of events fails", async () => {
    const events = Array.from({ length: 100 }, () => ({ type: "WatchEvent", actor: { login: "octocat" } }))
    fakeGithub({
      "/users/octocat/events/public": ({ page }) =>
        page === "1" ? events : Response.json({ message: "Server Error" }, { status: 502 }),
    })
    await expect(fetchCard(["recent_activity"])).rejects.toThrow("HTTP 502")
  })

  it.each(["calendar", "favorite_languages", "gists", "people"])("%s: the account does not exist", async (section) => {
    fakeGithub({}, () =>
      Response.json({
        data: { user: null },
        errors: [error("NOT_FOUND", ["user"], "Could not resolve to a User with the login of 'octocat'.")],
      })
    )
    // The words the public preview answers "no such account" for
    await expect(fetchCard([section])).rejects.toThrow("Could not resolve to a User")
  })
})

describe("an account with nothing to show still gets its card", () => {
  const none = { totalCount: 0, nodes: [] }
  const EMPTY: Answers = {
    userLanguages: () => ({ data: { user: { repositories: { nodes: [] } } } }),
    userStarredRepositories: () => ({ data: { user: { starredRepositories: none } } }),
    userTopRepositories: () => ({ data: { user: { topRepositories: { nodes: [] } } } }),
    userIntroduction: () => ({ data: { user: { bio: null, location: null } } }),
    userSponsorships: () => ({ data: { user: { sponsorshipsAsSponsor: none } } }),
    userSponsors: () => ({ data: { user: { sponsors: none } } }),
    userCalendar: () => ({ data: { user: { contributionsCollection: calendar(0) } } }),
    userFollowers: () => ({ data: { user: { followers: none } } }),
    userGists: () => ({ data: { user: { gists: none } } }),
    userStarLists: () => ({ data: { user: { lists: { nodes: [] } } } }),
    linesRepositories: () => ({ data: { user: { repositories: { nodes: [] } } } }),
    userRecentActivity: () => ({
      data: { user: { contributionsCollection: { commitContributionsByRepository: [] } } },
    }),
    "/users/octocat/events/public": () => [],
    // An empty repository: no content
    "/repos/acme/app/contributors": () => new Response(null, { status: 204 }),
  }

  it.each([
    ["favorite_languages", { languages: [] }],
    ["starred_repositories", { starredRepositories: none }],
    ["top_repositories", { topRepositories: [] }],
    ["introduction", { introduction: {} }],
    ["sponsorships", { sponsorships: none }],
    ["sponsors", { sponsors: none }],
    ["calendar", { calendar: { totalContributions: 0 } }],
    ["isocalendar", { isocalendar: {} }],
    ["recent_activity", { recentActivity: [] }],
    ["people", { people: none }],
    ["gists", { gists: none }],
    ["notable_contributions", { notableContributions: [] }],
    ["repository_contributors", { repositoryContributors: [] }],
    ["star_lists", { starLists: [] }],
    ["lines", { lines: { added: 0, deleted: 0 } }],
  ])("%s", async (section, data) => {
    fakeGithub(EMPTY)
    await expect(fetchCard([section])).resolves.toMatchObject(data)
  })

  it.each([404, 422])("takes a %i from the events API as the end of the list", async (status) => {
    fakeGithub({ "/users/octocat/events/public": () => Response.json({ message: "no" }, { status }) })
    await expect(fetchCard(["recent_activity"])).resolves.toMatchObject({ recentActivity: [] })
  })
})

describe("what GitHub left out of an answer is left out of the card, not the card with it", () => {
  const featured = (repositories: Record<string, unknown>): Answers => ({
    featuredRepositories: ({ repo }) => repositories[repo],
  })
  const found = { data: { repository: repository("app") } }
  const gone = {
    data: { repository: null },
    errors: [error("NOT_FOUND", ["repository"], "Could not resolve to a Repository with the name 'acme/gone'.")],
  }
  const denied = { data: { repository: null }, errors: [error("FORBIDDEN", ["repository"], SAML)] }

  it.each([
    ["gone", gone],
    ["denied", denied],
  ])("skips a featured repository that is %s and draws the others", async (_, answer) => {
    fakeGithub(featured({ app: found, other: answer }))
    const data = await fetchCard(["featured_repositories"], { featured_repositories_urls: "acme/other, acme/app" })
    expect(data.featuredRepositories?.map((r) => r.name)).toEqual(["app"])
  })

  it("says how to authorize the token when an organization denies every featured repository", async () => {
    fakeGithub(featured({ app: denied }))
    await expect(fetchCard(["featured_repositories"])).rejects.toThrow(/authorized for the organization.*Configure SSO/)
  })

  it("leaves out the repository sections of a repository that is gone", async () => {
    fakeGithub({
      ...featured({ app: gone }),
      repositoryStargazers: () => gone,
      repositoryContributors: () => gone,
      "/repos/acme/app/contributors": () => Response.json({ message: "Not Found" }, { status: 404 }),
    })
    const options = { people_type: "repository", people_repository: "acme/app" }
    await expect(
      fetchCard(["people", "repository_contributors", "featured_repositories"], options)
    ).resolves.toMatchObject({ people: { totalCount: 0 }, repositoryContributors: [], featuredRepositories: [] })
  })

  // What GitHub answers for facebook/react with a token of any other account
  const stargazers = (stargazerCount: number, totalCount: number, nodes: unknown[]) => ({
    repositoryStargazers: () => ({ data: { repository: { stargazerCount, stargazers: { totalCount, nodes } } } }),
  })
  const PEOPLE = { people_type: "repository", people_repository: "acme/app" }

  it("says why there is no list of stargazers for a repository of someone else", async () => {
    fakeGithub(stargazers(251577, 0, []))
    await expect(fetchCard(["people"], PEOPLE)).rejects.toThrow(/"people" section: .*account that administers it/)
  })

  it("keeps the card of a repository nobody starred yet", async () => {
    fakeGithub(stargazers(0, 0, []))
    await expect(fetchCard(["people"], PEOPLE)).resolves.toMatchObject({ people: { totalCount: 0, nodes: [] } })
  })

  it("lists the stargazers of a repository the account administers", async () => {
    fakeGithub(stargazers(14, 14, [person("ann")]), () => new Response(null, { status: 404 }))
    const data = await fetchCard(["people"], PEOPLE)
    expect(data.people).toMatchObject({ type: "repository", totalCount: 14, nodes: [{ login: "ann" }] })
  })

  it("reads the contributors from the commits when the REST list is refused", async () => {
    fakeGithub(
      {
        // What GitHub answers for torvalds/linux
        "/repos/acme/app/contributors": () =>
          Response.json({ message: "The history or contributor list is too large to list" }, { status: 403 }),
        repositoryContributors: () => ({
          data: {
            repository: { defaultBranchRef: { target: { history: { nodes: [{ author: { user: person("ann") } }] } } } },
          },
        }),
      },
      () => new Response(null, { status: 404 })
    )
    const data = await fetchCard(["repository_contributors"])
    expect(data.repositoryContributors).toEqual([{ login: "ann", name: null, avatarUrl: null, contributions: 1 }])
  })

  // The avatars fail too (the fake answers 404 for them): the people are drawn without them.
  it("draws the other followers when GitHub denies one", async () => {
    fakeGithub(
      {
        userFollowers: () => ({
          data: { user: { followers: { totalCount: 2, nodes: [null, person("ann")] } } },
          errors: [error("FORBIDDEN", ["user", "followers", "nodes", 0])],
        }),
      },
      () => new Response(null, { status: 404 })
    )
    const data = await fetchCard(["people"])
    expect(data.people).toMatchObject({ totalCount: 2, nodes: [{ login: "ann", avatarUrl: null }] })
  })

  // `repository` is non-null in the schema, so one denied repository takes `user` with it.
  it("leaves notable contributions out, and keeps the card, when one repository is denied", async () => {
    const path = ["user", "contributionsCollection", "commitContributionsByRepository", 3, "repository"]
    fakeGithub({
      userRecentActivity: () => ({ data: { user: null }, errors: [error("FORBIDDEN", path, SAML)] }),
      userCalendar: () => ({ data: { user: { contributionsCollection: calendar(4) } } }),
    })
    const data = await fetchCard(["calendar", "notable_contributions"])
    expect(data).toMatchObject({ calendar: { totalContributions: 4 }, notableContributions: [] })
  })

  it("keeps the other starred repositories when one was deleted", async () => {
    fakeGithub({
      userStarredRepositories: () => ({
        data: { user: { starredRepositories: { totalCount: 2, nodes: [repository("app"), null] } } },
        errors: [error("NOT_FOUND", ["user", "starredRepositories", "nodes", 1])],
      }),
    })
    const data = await fetchCard(["starred_repositories"])
    expect(data.starredRepositories?.nodes.map((r) => r.name)).toEqual(["app"])
  })

  const inUser = (list: string, nodes: unknown[], type: string) => ({
    data: { user: { [list]: { totalCount: nodes.length, nodes } } },
    errors: [error(type, ["user", list, "nodes", nodes.indexOf(null)], SAML)],
  })

  it("keeps the other repositories of a list when an organization denies one", async () => {
    const nodes = [null, repository("app")]
    const languages = { edges: [{ size: 10, node: { name: "Go", color: "#0" } }] }
    fakeGithub({
      userStarredRepositories: () => inUser("starredRepositories", nodes, "FORBIDDEN"),
      userTopRepositories: () => inUser("topRepositories", nodes, "FORBIDDEN"),
      userLanguages: () => inUser("repositories", [null, { isPrivate: false, languages }], "FORBIDDEN"),
      userStarLists: () => ({
        data: {
          user: { lists: { nodes: [{ name: "Go", isPrivate: false, items: { totalCount: 2, nodes } }] } },
        },
        errors: [error("FORBIDDEN", ["user", "lists", "nodes", 0, "items", "nodes", 0], SAML)],
      }),
    })
    const data = await fetchCard(["starred_repositories", "top_repositories", "favorite_languages", "star_lists"])
    expect(data.starredRepositories?.nodes.map((r) => r.name)).toEqual(["app"])
    expect(data.topRepositories?.map((r) => r.name)).toEqual(["app"])
    expect(data.languages).toEqual([{ name: "Go", color: "#0", size: 10 }])
    expect(data.starLists?.[0]?.repositories.map((r) => r.name)).toEqual(["app"])
  })

  it("keeps the stars of the other gists when one is gone", async () => {
    const gist = { name: "a.ts", description: null, url: "u", files: [], updatedAt: "2026-01-01", stargazerCount: 7 }
    fakeGithub({ userGists: () => inUser("gists", [null, gist], "NOT_FOUND") })
    expect((await fetchCard(["gists"])).gists).toMatchObject({ totalCount: 2, nodes: [{ stargazerCount: 7 }] })
  })

  it("does not take a rate limit beside part of the data for a missing item", async () => {
    fakeGithub({
      userFollowers: () => ({
        data: { user: { followers: { totalCount: 2, nodes: [person("ann"), null] } } },
        errors: [error("RATE_LIMITED", ["user", "followers", "nodes", 1], "API rate limit exceeded")],
      }),
    })
    await expect(fetchCard(["people"])).rejects.toThrow("API rate limit exceeded")
  })
})

describe("code_habits", () => {
  it("still reports a GitHub that is down as a warning on the card", async () => {
    everythingAnswers(() => Response.json({ message: "Server Error" }, { status: 502 }))
    await expect(fetchCard(["code_habits"])).resolves.toMatchObject({
      warnings: [{ type: "api_error", section: "code_habits" }],
    })
  })
})
