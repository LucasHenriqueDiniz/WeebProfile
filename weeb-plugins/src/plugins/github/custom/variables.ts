/**
 * What a GitHub drawing can write, and what GitHub is asked for it. Only what the plugin's
 * own sections fetch: nothing of essentialConfig comes here.
 */
import { randomColorWithString } from "../../../utils/string"
import type { DrawingUse, DrawingValues, ListFields } from "../../shared/custom"
import { isocalendarStats } from "../isocalendar"
import { withoutIgnoredLanguages } from "../languages"
import type { GithubConfig, GithubData } from "../types"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const percentOf = (count: number, whole: number): number => (whole > 0 ? Math.round((count / whole) * 1000) / 10 : 0)

/** The calendar of the last year: the profile's, which ends today whatever `calendar_year_mode` says. */
function yearValues(data: Partial<GithubData>): DrawingValues {
  const weeks = data.user?.contributionCalendar?.weeks
  if (!weeks?.length) return {}
  const days = weeks.flatMap((week, index) => week.contributionDays.map((day) => ({ ...day, week: index })))
  if (!days.length) return {}

  const totals = weeks.map((week) => week.contributionDays.reduce((sum, day) => sum + day.contributionCount, 0))
  const busiestWeek = Math.max(...totals)
  const busiestDay = Math.max(...days.map((day) => day.contributionCount))

  const byMonth = new Map<string, number>()
  for (const day of days) {
    const month = day.date.slice(0, 7)
    byMonth.set(month, (byMonth.get(month) ?? 0) + day.contributionCount)
  }
  // The twelve months that end with the newest day's, by the date text
  const newest = days.reduce((latest, day) => (day.date > latest ? day.date : latest), "")
  const newestMonth = Number(newest.slice(0, 4)) * 12 + Number(newest.slice(5, 7)) - 1
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = newestMonth - 11 + i
    const at = month % 12
    const count = byMonth.get(`${Math.floor(month / 12)}-${String(at + 1).padStart(2, "0")}`) ?? 0
    return { name: MONTHS[at], count }
  })
  const busiestMonth = Math.max(...months.map((month) => month.count))

  const { currentStreak, bestStreak } = isocalendarStats(days.map((day) => ({ count: day.contributionCount })))

  return {
    streak: currentStreak,
    best_streak: bestStreak,
    weeks: totals.map((count) => ({ count, percent: percentOf(count, busiestWeek) })),
    months: months.map(({ name, count }) => ({
      name,
      letter: name![0],
      count,
      percent: percentOf(count, busiestMonth),
    })),
    days: days.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      percent: percentOf(day.contributionCount, busiestDay),
      week: day.week,
      weekday: new Date(`${day.date}T00:00:00Z`).getUTCDay(),
    })),
  }
}

export function githubValues(config: GithubConfig, data: Partial<GithubData>): DrawingValues {
  const { user, introduction, activity } = data
  const repositories = data.repositories?.nodes
  const sum = (key: "stargazerCount" | "forkCount") => repositories?.reduce((total, repo) => total + repo[key], 0)

  const languages =
    data.languages && withoutIgnoredLanguages(data.languages, config.favorite_languages_ignore_languages)
  const size = languages?.reduce((total, language) => total + language.size, 0) ?? 0

  return {
    name: user?.name,
    login: user?.login,
    avatar: user?.avatarUrl,
    followers: user?.followers,
    following: user?.following,
    contributions: user?.contributionCalendar?.totalContributions,
    bio: introduction?.bio,
    company: introduction?.company,
    location: introduction?.location,
    stars: sum("stargazerCount"),
    forks: sum("forkCount"),
    repos: data.repositories?.totalCount,
    commits: activity?.totalCommitContributions,
    pull_requests: activity?.totalPullRequestContributions,
    issues: activity?.totalIssueContributions,
    reviews: activity?.totalPullRequestReviewContributions,
    languages: languages
      ?.sort((a, b) => b.size - a.size)
      .map((language) => ({
        name: language.name,
        color: language.color || randomColorWithString(language.name),
        percent: percentOf(language.size, size),
      })),
    top_repos: data.topRepositories?.map((repo) => ({
      name: repo.name,
      stars: repo.stargazerCount,
      forks: repo.forkCount,
      language: repo.primaryLanguage?.name,
      color: repo.primaryLanguage?.color,
      description: repo.description,
    })),
    ...yearValues(data),
  }
}

export const githubItems: ListFields = {
  languages: ["name", "color", "percent"],
  top_repos: ["name", "stars", "forks", "language", "color", "description"],
  weeks: ["count", "percent"],
  months: ["name", "letter", "count", "percent"],
  days: ["date", "count", "percent", "week", "weekday"],
}

/** The section each variable's data comes from. */
const SOURCES: Record<string, readonly string[]> = {
  profile: [
    "name",
    "login",
    "avatar",
    "followers",
    "following",
    "contributions",
    "streak",
    "best_streak",
    "weeks",
    "months",
    "days",
  ],
  introduction: ["bio", "company", "location"],
  repositories: ["stars", "forks", "repos"],
  activity: ["commits", "pull_requests", "issues", "reviews"],
  favorite_languages: ["languages"],
  top_repositories: ["top_repos"],
}

export function githubFetchConfig<T extends GithubConfig>(config: T, use: DrawingUse): T {
  const wanted = Object.entries(SOURCES)
    .filter(([, names]) => names.some((name) => use.names.has(name)))
    .map(([section]) => section)
  return { ...config, sections: [...new Set([...config.sections, ...wanted])] }
}
