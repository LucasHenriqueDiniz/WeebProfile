import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PluginManager } from "../../manager"

/**
 * Recent Activity against a fake GitHub that answers in the format of 22/12/2026. A push event
 * brings no `commits` and no `size`, a pull request no `title`, `merged` or `html_url`, and a
 * merge is an action of its own. Read in the old format, every push was "0 commit", every pull
 * request "PR #12", and the merged ones were left out.
 */

const BEFORE = "8721c65b00b478a2894db6d42d0397f6791d9c08"
const HEAD = "2c387f18df4299f46edd1289e98a188b5b40d171"
const NEW_BRANCH = "0".repeat(40)

type Event = { type: string; repo?: string; payload: Record<string, unknown> }

const push = (payload: Record<string, unknown> = {}, repo?: string): Event => ({
  type: "PushEvent",
  repo,
  payload: { repository_id: 1, push_id: 2, ref: "refs/heads/main", head: HEAD, before: BEFORE, ...payload },
})
const pull = (action: string, number = 12, repo = "acme/app"): Event => {
  const url = `https://api.github.com/repos/${repo}`
  const side = { ref: "main", sha: HEAD, repo: { id: 1, url, name: "app" } }
  const pull_request = { url: `${url}/pulls/${number}`, id: 1, number, head: side, base: side }
  return { type: "PullRequestEvent", repo, payload: { action, number, pull_request } }
}

/** `author` is null when the e-mail of the commit has no GitHub account. */
const commit = (message: string, author: string | null = "Octocat", parents = 1) => ({
  sha: HEAD,
  commit: { message },
  author: author === null ? null : { login: author },
  parents: Array(parents).fill({ sha: BEFORE }),
})
const file = (additions: number, deletions: number) => ({ filename: "a.ts", additions, deletions })
const comparison = (commits: Array<string | ReturnType<typeof commit>>, files = [file(107, 43)]) => ({
  status: commits.length > 0 ? "ahead" : "behind",
  total_commits: commits.length,
  commits: commits.map((c) => (typeof c === "string" ? commit(c) : c)),
  files,
})
const denied = () => Response.json({ message: "Not Found" }, { status: 404 })

interface Github {
  events: Event[]
  compare?: () => unknown
  /** The repositories made private after the events. */
  madePrivate?: string[]
  /** GraphQL, for the repositories and pull requests it does not find */
  missing?: { repositories?: string[]; pullRequests?: number[] }
  graphql?: (query: string) => Response | undefined
}

let asked: string[]
/** The GraphQL queries among them. */
let queries: string[]

/** Answers what the query asks for: each `r0: repository` with its `p12: pullRequest`. */
function graphqlAnswer(query: string, variables: Record<string, string>, { missing, madePrivate }: Github) {
  const errors: unknown[] = []
  const data: Record<string, Record<string, unknown> | null> = {}
  const notFound = (path: string[]) => errors.push({ type: "NOT_FOUND", path, message: "Could not resolve" })
  for (const [, alias, i, fields] of query.matchAll(/(r(\d+)): repository\([^)]*\) \{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    const name = `${variables[`o${i}`]}/${variables[`n${i}`]}`
    if (missing?.repositories?.includes(name)) {
      data[alias!] = null
      notFound([alias!])
      continue
    }
    const repository: Record<string, unknown> = { isPrivate: madePrivate?.includes(name) ?? false }
    for (const [, pullAlias, number] of fields!.matchAll(/(p\d+): pullRequest\(number: (\d+)\)/g)) {
      const found = !missing?.pullRequests?.includes(Number(number))
      repository[pullAlias!] = found
        ? { title: `Title of ${number}`, additions: 39, deletions: 8, changedFiles: 4 }
        : null
      if (!found) notFound([alias!, pullAlias!])
    }
    data[alias!] = repository
  }
  return Response.json({ data, ...(errors.length > 0 ? { errors } : {}) })
}

function fakeGithub(github: Github) {
  asked = []
  queries = []
  const events = github.events.map(({ type, repo = "acme/app", payload }, i) => ({
    type,
    payload,
    actor: { login: "octocat" },
    repo: { name: repo, url: `https://api.github.com/repos/${repo}` },
    created_at: new Date(Date.now() - (i + 1) * 60_000).toISOString(),
  }))
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const request = input instanceof Request ? input : new Request(String(input), init)
    const { pathname } = new URL(request.url)
    asked.push(pathname)
    if (pathname === "/users/octocat/events/public") return Response.json(events)
    if (pathname === "/graphql") {
      const { query, variables } = (await request.json()) as { query: string; variables: Record<string, string> }
      queries.push(query)
      return github.graphql?.(query) ?? graphqlAnswer(query, variables, github)
    }
    const answer = pathname.includes("/compare/") ? github.compare?.() : undefined
    if (answer === undefined) throw new Error(`unexpected request: ${pathname}`)
    return answer instanceof Response ? answer : Response.json(answer)
  })
}

const plugin = () => PluginManager.getInstance().get("github")!
const card = (options: Record<string, unknown> = {}) =>
  ({ enabled: true, username: "octocat", sections: ["recent_activity"], ...options }) as never

async function activity(github: Github, options: Record<string, unknown> = {}) {
  fakeGithub(github)
  const data = (await plugin().fetchData(card(options), false, { pat: "ghp_test" })) as never as {
    recentActivity: Array<{ type: string; title: string; repository: string; url: string; filesChanged?: unknown }>
  }
  return data.recentActivity
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe("recent activity, push", () => {
  it("shows the message of a push of one commit, and links it", async () => {
    const message = "editor: guard the canvas size\n\nThe body of the message."
    expect(await activity({ events: [push()], compare: () => comparison([message]) })).toMatchObject([
      {
        type: "commit",
        title: "editor: guard the canvas size",
        url: `https://github.com/acme/app/commit/${HEAD}`,
        filesChanged: { files: 1, additions: 107, deletions: 43 },
      },
    ])
    expect(asked).toContain(`/repos/acme/app/compare/${BEFORE}...${HEAD}`)
  })

  it("counts the commits of a larger push, and links the comparison", async () => {
    const compare = () => comparison(["one", "two", "three"])
    expect(await activity({ events: [push()], compare })).toMatchObject([
      { title: "3 commits", url: `https://github.com/acme/app/compare/${BEFORE}...${HEAD}` },
    ])
  })

  it("cuts a long message without breaking an emoji in half", async () => {
    const compare = () => comparison(["a".repeat(76) + "🎉🎉🎉🎉🎉"])
    expect((await activity({ events: [push()], compare }))[0]!.title).toBe("a".repeat(76) + "🎉...")
  })

  // GitHub lists 300 files at most, so the sums would be short
  it("leaves the lines out of a push of 300 files or more", async () => {
    const compare = () => comparison(["huge"], Array(300).fill(file(1, 1)))
    const [huge] = await activity({ events: [push()], compare })
    expect(huge!.title).toBe("huge")
    expect(huge!.filesChanged).toBeUndefined()
  })

  it.each([
    ["the comparison fails", push(), { compare: denied }],
    ["a force push went back to an older commit", push(), { compare: () => comparison([], []) }],
    ["the repository is gone", push(), { missing: { repositories: ["acme/app"] } }],
    ["the branch is new", push({ before: NEW_BRANCH }), {}],
    ["GraphQL is down", push(), { graphql: () => new Response("<html></html>", { status: 502 }) }],
  ])("says where it was pushed to when %s", async (_, event, github: Partial<Github>) => {
    expect(await activity({ events: [event], ...github })).toMatchObject([
      { type: "commit", title: "Pushed to main", url: `https://github.com/acme/app/commit/${HEAD}` },
    ])
  })

  /**
   * A comparison has every commit that `head` has and `before` does not. After a rebase or a
   * merge of main, "46 commits" and their lines were mostly the other people's.
   */
  it.each([
    [
      "a rebase brought the commits of the base branch along",
      { ...comparison(["mine", commit("theirs", "hubot")]), status: "diverged" },
    ],
    ["a rebase left one commit", { ...comparison(["mine"]), status: "diverged" }],
    ["main was merged into the branch", comparison(["theirs, unlinked", commit("Merge main", "octocat", 2)])],
    ["the branch moved forward to main", comparison(["mine", commit("theirs", "hubot")])],
    ["it merged the pull request of someone else", comparison([commit("Fix the build (#7)", "hubot")])],
    ["GitHub does not list all of its commits", { ...comparison(["mine"]), total_commits: 251 }],
  ])("says where it was pushed to, with no numbers, when %s", async (_, answer) => {
    const [pushed] = await activity({ events: [push()], compare: () => answer })
    expect(pushed).toMatchObject({ title: "Pushed to main", url: `https://github.com/acme/app/commit/${HEAD}` })
    expect(pushed!.filesChanged).toBeUndefined()
  })

  it("counts a commit whose e-mail has no GitHub account", async () => {
    const compare = () => comparison([commit("one", null), "two"])
    expect(await activity({ events: [push()], compare })).toMatchObject([{ title: "2 commits" }])
  })

  it("keeps the slashes of the branch's name", async () => {
    const event = push({ ref: "refs/heads/fix/linux-resize", before: NEW_BRANCH })
    expect(await activity({ events: [event] })).toMatchObject([{ title: "Pushed to fix/linux-resize" }])
  })
})

describe("recent activity, pull request", () => {
  it("shows the title, and the merged ones too", async () => {
    const url = "https://github.com/acme/app/pull/12"
    const filesChanged = { files: 4, additions: 39, deletions: 8 }
    expect(await activity({ events: [pull("merged"), pull("closed"), pull("opened")] })).toMatchObject([
      { type: "merged", title: "#12 Title of 12", url, filesChanged },
      { type: "closed", title: "#12 Title of 12", url, filesChanged },
      { type: "pr", title: "#12 Title of 12", url, filesChanged },
    ])
  })

  // Both were "PR #12 Title", as if the pull request had been opened twice
  it.each(["default", "terminal"])(
    "tells one closed without merging from one opened, in the %s style",
    async (style) => {
      const options = { style, size: "half" }
      const draw = async (action: string) => {
        const recentActivity = await activity({ events: [pull(action)] }, options)
        return renderToStaticMarkup(plugin().render(card(options), { recentActivity } as never))
      }
      if (style === "terminal") {
        expect(await draw("closed")).toMatch(/>CLOSED<.*#12 Title of 12/)
        expect(await draw("opened")).toMatch(/>PR<.*#12 Title of 12/)
      } else {
        expect(await draw("closed")).toMatch(/#12 Title of 12<.*>Closed · /)
        expect(await draw("opened")).toMatch(/#12 Title of 12<.*>Opened · /)
      }
    }
  )

  it("still leaves out what is not news (labeled, assigned)", async () => {
    expect(await activity({ events: [pull("labeled"), pull("assigned"), pull("opened")] })).toHaveLength(1)
  })

  it.each([
    ["it is gone", { missing: { pullRequests: [12] } }],
    ["the repository is gone", { missing: { repositories: ["acme/app"] } }],
    ["GraphQL is down", { graphql: () => new Response("<html></html>", { status: 502 }) }],
  ])("says what happened to it when %s", async (_, github: Partial<Github>) => {
    const events = [pull("merged"), pull("closed"), pull("opened")]
    expect((await activity({ events, ...github })).map((a) => a.title)).toEqual([
      "Merged #12",
      "Closed #12",
      "Opened #12",
    ])
  })

  it("does not lose the titles of the others with the one that is gone", async () => {
    const events = [pull("opened", 1, "acme/gone"), pull("opened", 2), pull("opened", 3), pull("merged", 4, "acme/lib")]
    const missing = { repositories: ["acme/gone"], pullRequests: [3] }
    expect((await activity({ events, missing })).map((a) => a.title)).toEqual([
      "Opened #1",
      "#2 Title of 2",
      "Opened #3",
      "#4 Title of 4",
    ])
  })
})

describe("recent activity, details", () => {
  it("shows the details of a private repository when the card includes them", async () => {
    const compare = () => comparison(["secret plan"])
    const github = { events: [push(), pull("opened")], madePrivate: ["acme/app"], compare }
    expect((await activity(github, { repositories_use_private: true })).map((a) => a.title)).toEqual([
      "secret plan",
      "#12 Title of 12",
    ])
  })

  // Its name, its branch and the pull request's number used to stay on the card
  it("leaves out a repository made private, and shows older activity in its place", async () => {
    const branch = { type: "CreateEvent", payload: { ref_type: "branch", ref: "secret-plan" } }
    const events = [
      ...[push(), pull("opened", 1), branch].map((event) => ({ ...event, repo: "acme/secret" })),
      pull("opened", 2, "acme/app"),
      push({}, "acme/secret"),
      push({}, "acme/hidden"),
      pull("merged", 3, "acme/lib"),
      pull("merged", 4, "acme/lib"),
    ]
    const madePrivate = ["acme/secret", "acme/hidden"]
    const shown = await activity({ events, madePrivate }, { recent_activity_max: 2 })
    expect(shown.map((a) => `${a.repository} ${a.title}`)).toEqual(["acme/app #2 Title of 2", "acme/lib #3 Title of 3"])
    // One query for each round that left something out, one for the last, and no comparison
    expect(asked.filter((path) => path.includes("/compare/"))).toEqual([])
    expect(queries.length).toBeLessThanOrEqual(3)
  })

  it("keeps a repository GitHub says nothing about, without details", async () => {
    const events = [push(), pull("opened")]
    const graphql = () => new Response("<html></html>", { status: 502 })
    expect((await activity({ events, graphql })).map((a) => a.title)).toEqual(["Pushed to main", "Opened #12"])
  })

  // Only the first `max * 2` events were looked at, whatever they were
  it("goes past the events it does not show until the card is full", async () => {
    const events = [...Array(30).fill(pull("labeled")), ...Array.from({ length: 8 }, (_, i) => pull("opened", i + 1))]
    expect(await activity({ events }, { recent_activity_max: 5 })).toHaveLength(5)
  })

  // They may take 10 of the 45 s all the sections share, and the card can do without them
  it("asks for the details after every section of the card", async () => {
    const user = { login: "octocat", bio: "Hi" }
    const graphql = (query: string) =>
      query.includes("activityDetails") ? undefined : Response.json({ data: { user } })
    const shown = await activity(
      { events: [pull("opened")], graphql },
      { sections: ["recent_activity", "introduction"] }
    )
    expect(shown).toMatchObject([{ title: "#12 Title of 12" }])
    expect(queries.map((query) => query.includes("activityDetails"))).toEqual([false, true])
  })

  it("asks only for what the card shows: one query, and one comparison per push", async () => {
    const events = Array.from({ length: 40 }, (_, i) => (i % 2 === 0 ? push({}, `acme/r${i}`) : pull("opened", i)))
    expect(await activity({ events, compare: () => comparison(["x"]) }, { recent_activity_max: 6 })).toHaveLength(6)
    expect(asked.filter((path) => path === "/graphql")).toHaveLength(1)
    expect(asked.filter((path) => path.includes("/compare/"))).toHaveLength(3)
    expect(asked).toHaveLength(5)
  })

  it("asks for nothing when no activity needs it", async () => {
    const events = [{ type: "CreateEvent", payload: { ref_type: "branch", ref: "next" } }]
    expect(await activity({ events }, { repositories_use_private: true })).toMatchObject([
      { type: "branch", title: "next" },
    ])
    expect(asked).toEqual(["/users/octocat/events/public"])
  })

  it.each(["default", "terminal"])("never draws 0 commit or a bare PR number, in the %s style", async (style) => {
    const options = { style, size: "half" }
    const recentActivity = await activity(
      { events: [push(), pull("merged"), pull("opened")], compare: denied },
      options
    )
    const text = renderToStaticMarkup(plugin().render(card(options), { recentActivity } as never))
    expect(text).toContain("Pushed to main")
    expect(text).toContain("#12 Title of 12")
    expect(text).not.toMatch(/0 commit|PR #/)
  })
})
