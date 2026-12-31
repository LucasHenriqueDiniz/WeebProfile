import { describe, expect, it } from "vitest"
import { drawCustom, drawingUse } from "../shared/custom"
import { chosenDrawing } from "../shared/custom/source"
import { withoutNetwork } from "../shared/custom/test-helpers"
import { textWidth } from "../../utils/text-lines"
import { githubCustom } from "./custom"
import { githubPlugin } from "./index"
import { getMockGithubData } from "./services/mock-data"
import type { GithubConfig, GithubData } from "./types"

withoutNetwork()

const config = (extra: Partial<GithubConfig> & Record<string, unknown> = {}): GithubConfig => ({
  enabled: true,
  sections: ["custom"],
  username: "octocat",
  ...extra,
})

const values = (data: Partial<GithubData>, extra: Record<string, unknown> = {}) =>
  githubCustom.values(config(extra), data as GithubData)

const sectionsFor = (svg: string, sections: string[] = []) =>
  githubCustom.fetchConfig(config({ sections }), drawingUse(svg, {}, githubCustom.items)).sections

const day = (date: string, contributionCount: number) => ({ date, contributionCount, color: "#000" })

describe("GitHub drawing values", () => {
  it("has every variable with the mock data", async () => {
    const mock = await getMockGithubData()
    const all = values(mock)
    expect(all).toMatchObject({
      name: mock.user.name,
      login: mock.user.login,
      avatar: mock.user.avatarUrl,
      followers: mock.user.followers,
      following: mock.user.following,
      contributions: mock.user.contributionCalendar.totalContributions,
      bio: mock.introduction!.bio,
      company: mock.introduction!.company,
      location: mock.introduction!.location,
      stars: mock.repositories.nodes.reduce((sum, repo) => sum + repo.stargazerCount, 0),
      forks: mock.repositories.nodes.reduce((sum, repo) => sum + repo.forkCount, 0),
      repos: mock.repositories.totalCount,
      commits: mock.activity.totalCommitContributions,
      pull_requests: mock.activity.totalPullRequestContributions,
      issues: mock.activity.totalIssueContributions,
      reviews: mock.activity.totalPullRequestReviewContributions,
    })
    for (const name of ["streak", "best_streak"]) expect(all[name]).toEqual(expect.any(Number))
    expect(all.weeks).toHaveLength(mock.user.contributionCalendar.weeks.length)
    expect(all.months).toHaveLength(12)
    expect(all.top_repos).toHaveLength(mock.topRepositories!.length)
    expect(all.languages).toHaveLength(mock.languages.length)
  })

  it("reads the last year of the profile, not the calendar section", () => {
    const user = {
      contributionCalendar: {
        totalContributions: 6,
        weeks: [
          { contributionDays: [day("2025-12-31", 1), day("2026-01-01", 2)] },
          { contributionDays: [day("2026-01-04", 3)] },
        ],
      },
    }
    const all = values({ user, calendar: { totalContributions: 0, weeks: [] } } as never)
    expect(all.contributions).toBe(6)
    expect(all.streak).toBe(3)
    expect(all.best_streak).toBe(3)
    expect(all.weeks).toEqual([
      { count: 3, percent: 100 },
      { count: 3, percent: 100 },
    ])
    expect(all.days).toEqual([
      { date: "2025-12-31", count: 1, percent: 33.3, week: 0, weekday: 3 },
      { date: "2026-01-01", count: 2, percent: 66.7, week: 0, weekday: 4 },
      { date: "2026-01-04", count: 3, percent: 100, week: 1, weekday: 0 },
    ])
    const months = all.months as { name: string; letter: string; count: number; percent: number }[]
    expect(months.map((month) => month.name)).toEqual([
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
      "Jan",
    ])
    expect(months.slice(-2)).toEqual([
      { name: "Dec", letter: "D", count: 1, percent: 20 },
      { name: "Jan", letter: "J", count: 5, percent: 100 },
    ])
  })

  it("shares what is left after the ignored languages, largest first, with a color each", () => {
    const languages = [
      { name: "CSS", size: 1, color: "" },
      { name: "HTML", size: 100, color: "#e34c26" },
      { name: "TypeScript", size: 2, color: "#3178c6" },
    ]
    const all = values({ languages }, { favorite_languages_ignore_languages: " html " })
    expect(all.languages).toEqual([
      { name: "TypeScript", color: "#3178c6", percent: 66.7 },
      { name: "CSS", color: expect.stringMatching(/^#[0-9A-F]{6}$/), percent: 33.3 },
    ])
  })

  it.each([{}, { user: {} }, { repositories: {} }, { user: { contributionCalendar: { weeks: [] } } }])(
    "takes partial data (%j)",
    (data) => {
      const all = values(data as never)
      for (const value of Object.values(all)) expect(value).toBeUndefined()
    }
  )

  it("never holds a secret", async () => {
    const secrets = { pat: "ghp_SECRET1", apiKey: "SECRET2", steamId: "SECRET3" }
    const all = values(await getMockGithubData(), {
      ...secrets,
      essential: { pat: "SECRET4" },
      nonEssential: { token: "SECRET5" },
    })
    expect(JSON.stringify(all)).not.toContain("SECRET")
  })
})

describe("GitHub drawing lists", () => {
  it("have the fields they are said to have", async () => {
    const lists = Object.entries(values(await getMockGithubData())).filter(([, value]) => Array.isArray(value))
    expect(Object.fromEntries(lists.map(([name, items]) => [name, Object.keys((items as object[])[0]!)]))).toEqual(
      githubCustom.items
    )
  })
})

describe("GitHub drawing designs", () => {
  it("are the ones the metadata offers", async () => {
    const { githubPluginMetadata } = await import("./plugin.metadata")
    const section = githubPluginMetadata.sections.find((each) => each.id === "custom")!
    const option = section.configOptions![0] as { defaultValue: string; options: { value: string }[] }
    expect(option.options.map((each) => each.value)).toEqual([...githubCustom.designs.map((each) => each.id), "own"])
    expect(option.defaultValue).toBe(githubCustom.designs[0]!.id)
  })

  it.each(githubCustom.designs.flatMap((design) => [[design.id, "half"] as const, [design.id, "full"] as const]))(
    "%s draws every variable it writes (%s)",
    async (custom_design, size) => {
      const { text, fields } = chosenDrawing({ custom_design }, githubCustom.designs, size)
      const drawing = drawCustom({
        text,
        fields,
        values: values(await getMockGithubData()),
        scope: "c_github",
        width: size === "full" ? 830 : 415,
      })
      expect(drawing.missing).toEqual([])
    }
  )
})

describe("the aquarium", () => {
  const drawn = (percents: number[]) => {
    const names = ["TypeScript", "JavaScript", "CoffeeScript", "TypeScript", "JavaScript"]
    const languages = percents.map((percent, i) => ({ name: names[i], percent, color: "#3178c6" }))
    const { half: text } = githubCustom.designs.find((each) => each.id === "aquarium")!
    const { svg } = drawCustom({ text, values: { languages, contributions: 1 }, scope: "c_github", width: 415 })
    const places = [...svg.matchAll(/__p(\d):where\([^)]*\)\{transform:translate\((\d+)px,(\d+)px\)/g)]
    const names5 = [
      ...svg.matchAll(/__p(\d)"><g [^>]*><text y="([\d.]+)" font-size="13"[^>]*>([^<]*)<tspan[^>]*>([^<]*)/g),
    ]
    return {
      svg,
      labels: names5.map(([, n, down, name, share]) => {
        const [, , x, y] = places.find((place) => place[1] === n)!
        const half = textWidth(Number(n) < 3 ? name! + share! : name!, 13, "poppins", 600) / 2
        return { from: Number(x) - half, to: Number(x) + half, y: Number(y) + Number(down) }
      }),
    }
  }

  it.each([
    ["one language ahead", [60, 25, 8, 4, 3]],
    ["all alike", [20, 20, 20, 20, 20]],
  ])("writes every name whole, between the edges and over the sand's balloon (%s)", (_, percents) => {
    const { svg, labels } = drawn(percents)
    expect(labels).toHaveLength(5)
    for (const { from, to, y } of labels) {
      expect(from).toBeGreaterThan(4)
      expect(to).toBeLessThan(411)
      expect(y).toBeLessThan(220)
    }
    // No fish over a name
    expect(svg.lastIndexOf("#c_github__fish")).toBeLessThan(svg.indexOf('font-size="13"'))
  })
})

describe("GitHub drawing fetch", () => {
  it.each([
    ["{{followers}}", ["profile"]],
    ["{{contributions}} {{streak}} {{#months}}{{/months}}", ["profile"]],
    ["{{bio}}", ["introduction"]],
    ["{{stars}}", ["repositories"]],
    ["{{repos}}", ["repositories"]],
    ["{{reviews}}", ["activity"]],
    ["{{languages.1.percent}}", ["favorite_languages"]],
    ["{{#top_repos 3}}{{/top_repos}}", ["top_repositories"]],
    ["{{#languages}}{{name}}{{/languages}}", ["favorite_languages"]],
    ["{{#languages}}{{login}}{{/languages}}", ["profile", "favorite_languages"]],
    ["{{$title = hi}}", []],
  ])("asks for what %s reads", (svg, sections) => {
    expect(sectionsFor(svg)).toEqual(sections)
  })

  it("keeps the card's sections, once each", () => {
    expect(sectionsFor("{{followers}} {{commits}}", ["activity", "gists"])).toEqual(["activity", "gists", "profile"])
  })
})

describe("GitHub cards with a drawing and other sections", () => {
  const data = {
    introduction: { location: "Somewhere" },
    activity: { organizations: 3 },
    stargazers: { totalCount: 1, repositories: [{ name: "a", stargazerCount: 1 }] },
  } as never

  it.each(["introduction", "stargazers"])("does not let what the drawing fetched change %s", (section) => {
    const height = (sections: string[]) => githubPlugin.calculateHeight(config({ sections }) as never, data, "half")
    const drawing = height(["custom"])
    const alone = githubPlugin.calculateHeight(
      config({ sections: [section] }) as never,
      { introduction: { location: "Somewhere" } } as never,
      "half"
    )
    expect(height([section, "custom"])).toBe(alone + drawing)
  })
})
