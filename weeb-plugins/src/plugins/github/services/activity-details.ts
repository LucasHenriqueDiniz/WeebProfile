/**
 * What the events API stopped sending about a push and a pull request: the commits, the title,
 * the lines changed. An event now brings only the ids (`before` and `head`, or the number), so
 * the rest is asked for, and only for the activities the card shows.
 *
 * None of it is worth losing the card. The activity comes in with a title that is true by
 * itself ("Pushed to main", "Merged #12") and keeps it when GitHub does not answer.
 */

import type { Octokit } from "@octokit/rest"
import { GraphqlResponseError } from "@octokit/graphql"
import type { GithubData } from "../types"

export type Activity = NonNullable<GithubData["recentActivity"]>[number]

/** What the event says about the activity, to ask for the rest. */
export type ActivitySource = { pullRequest: number } | { before?: string; head?: string }

/**
 * Time for all the details of a card. A comparison takes about 1 s and a Worker opens six
 * connections at a time, so 50 pushes, the most a card shows, take about 8 s.
 */
const DETAILS_BUDGET_MS = 10_000

const MAX_TITLE_LENGTH = 80

/** Files a comparison lists at most. With this many there may be more, and the sums are short. */
const MAX_COMPARED_FILES = 300

/** `before` of a push that created the branch: there is nothing to compare with. */
const NO_COMMIT = /^0*$/

interface PullRequestDetails {
  title: string
  additions: number
  deletions: number
  changedFiles: number
}

/** A repository by its alias, with its pull requests by theirs (`p12`). */
type RepositoryDetails = { isPrivate: boolean } & Record<`p${number}`, PullRequestDetails | null | undefined>

function shortTitle(text: string): string {
  // By code point: cutting an emoji in half leaves a character that is not one
  const line = [...text.split("\n")[0]!.trim()]
  return line.length > MAX_TITLE_LENGTH ? line.slice(0, MAX_TITLE_LENGTH - 3).join("") + "..." : line.join("")
}

/**
 * The repositories of the activities and the pull requests among them, in one GraphQL call. A
 * repository or pull request the token cannot see fails its own alias; the others still arrive,
 * in the error's data.
 */
async function fetchRepositories(
  rest: Octokit,
  pullRequests: Map<string, Set<number>>,
  signal: AbortSignal
): Promise<Map<string, RepositoryDetails>> {
  const repositories = new Map<string, RepositoryDetails>()
  const names = [...pullRequests.keys()]
  if (names.length === 0) return repositories

  const variables: Record<string, string> = {}
  const declarations: string[] = []
  const fields = names.map((name, i) => {
    const [owner = "", repo = ""] = name.split("/")
    variables[`o${i}`] = owner
    variables[`n${i}`] = repo
    declarations.push(`$o${i}: String!, $n${i}: String!`)
    const pulls = [...pullRequests.get(name)!].map(
      (number) => `p${number}: pullRequest(number: ${number}) { title additions deletions changedFiles }`
    )
    return `r${i}: repository(owner: $o${i}, name: $n${i}) { isPrivate ${pulls.join(" ")} }`
  })

  type Result = Record<string, RepositoryDetails | null>
  let data: Result | undefined
  try {
    const query = `query activityDetails(${declarations.join(", ")}) { ${fields.join(" ")} }`
    data = await rest.graphql<Result>(query, { ...variables, request: { signal } })
  } catch (error) {
    data = error instanceof GraphqlResponseError ? (error.data as Result) : undefined
  }

  names.forEach((name, i) => {
    const repository = data?.[`r${i}`]
    if (repository) repositories.set(name, repository)
  })
  return repositories
}

/**
 * The message of a push of one commit, or how many commits it had. When some of them may be of
 * someone else, the activity keeps "Pushed to main", with no numbers, because a comparison is
 * not the push: it has every commit that `head` has and `before` does not.
 * - After a rebase (`diverged`) that includes what the base branch received meanwhile.
 * - So it does after a merge. The answer does not say which of the commits came with it, nor
 *   tells a merge of main into the branch from one of the branch into main.
 * - Without either, a branch moved forward to main, or a pull request merged with a squash,
 *   has commits whose author is someone else.
 */
async function describePush(
  rest: Octokit,
  activity: Activity,
  { before, head }: { before?: string; head?: string },
  login: string,
  signal: AbortSignal
): Promise<void> {
  if (!before || !head || NO_COMMIT.test(before)) return
  const [owner = "", repo = ""] = activity.repository.split("/")
  const { data } = await rest.repos.compareCommits({ owner, repo, base: before, head, request: { signal } })

  const count = data.total_commits
  // `behind` is a force push to an older commit. And past 250 commits the list is not complete
  if (data.status !== "ahead" || data.commits.length < count) return
  // A commit whose e-mail has no GitHub account has no author here, and may well be theirs
  const isTheirs = ({ author, parents }: (typeof data.commits)[number]) =>
    parents.length < 2 && (!author?.login || author.login.toLowerCase() === login.toLowerCase())
  if (!data.commits.every(isTheirs)) return

  const message = count === 1 ? shortTitle(data.commits[0]?.commit.message ?? "") : ""
  activity.title = message || `${count} commit${count === 1 ? "" : "s"}`
  if (count > 1) activity.url = `https://github.com/${activity.repository}/compare/${before}...${head}`

  const files = data.files ?? []
  if (files.length > 0 && files.length < MAX_COMPARED_FILES) {
    activity.filesChanged = {
      files: files.length,
      additions: files.reduce((sum, file) => sum + file.additions, 0),
      deletions: files.reduce((sum, file) => sum + file.deletions, 0),
    }
  }
}

function describePullRequest(activity: Activity, number: number, details: PullRequestDetails | null | undefined): void {
  if (!details?.title) return
  activity.title = `#${number} ${details.title}`
  if (details.changedFiles > 0) {
    activity.filesChanged = {
      files: details.changedFiles,
      additions: details.additions,
      deletions: details.deletions,
    }
  }
}

/**
 * Completes the activities in place. `sources` has the ones that need it.
 *
 * `showPrivate`: the events are public, but the repository may have been made private since,
 * and then its titles and messages stay off the card unless the user wants private ones there.
 */
export async function addActivityDetails(
  rest: Octokit,
  shown: Activity[],
  sources: Map<Activity, ActivitySource>,
  { login, showPrivate, budget }: { login: string; showPrivate: boolean; budget: AbortSignal }
): Promise<void> {
  const pending = shown.filter((activity) => sources.has(activity))
  const pullRequests = new Map<string, Set<number>>()
  for (const activity of pending) {
    const numbers = pullRequests.get(activity.repository) ?? new Set<number>()
    pullRequests.set(activity.repository, numbers)
    const source = sources.get(activity)!
    if ("pullRequest" in source) numbers.add(source.pullRequest)
  }

  const signal = AbortSignal.any([budget, AbortSignal.timeout(DETAILS_BUDGET_MS)])
  const repositories = await fetchRepositories(rest, pullRequests, signal)

  await Promise.all(
    pending.map(async (activity) => {
      const repository = repositories.get(activity.repository)
      // Without an answer there is no telling whether it is private
      if (!repository || (repository.isPrivate && !showPrivate)) return
      const source = sources.get(activity)!
      if ("pullRequest" in source) {
        describePullRequest(activity, source.pullRequest, repository[`p${source.pullRequest}`])
      } else {
        await describePush(rest, activity, source, login, signal).catch(() => {})
      }
    })
  )
}
