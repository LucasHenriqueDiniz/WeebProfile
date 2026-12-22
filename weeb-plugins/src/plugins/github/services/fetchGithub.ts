import { graphql } from "@octokit/graphql"
import { Octokit } from "@octokit/rest"
import { GraphqlResponseError } from "@octokit/graphql"
import type { GithubConfig, GithubData, ContributionWeek } from "../types"
import {
  SECTION_QUERIES,
  FOLLOWERS_QUERY,
  REPOSITORY_STARGAZERS_QUERY,
  REPOSITORY_CONTRIBUTORS_QUERY,
  FEATURED_REPOSITORIES_QUERY,
  RECENT_ACTIVITY_QUERY,
  REPOSITORIES_QUERY,
  STAR_LISTS_QUERY,
  FOLLOWUP_QUERY,
} from "./queries"
import { getMockGithubData } from "./mock-data"
import { fetchLinesData } from "./fetchLines"
import { lastSixMonthsStart, firstDayOfLastSixMonths } from "../utils"
import { duration, isocalendarFromCalendar, isocalendarWindow } from "../isocalendar"
import { urlToDataUriDirect } from "../../../utils/image-to-base64"
import { randomColorWithString } from "../../../utils/string"
import { codeHabitsClock } from "./code-habits-clock"

// Under the dashboard's 60 s; code_habits stops itself at 30 s within it.
const GITHUB_BUDGET_MS = 45_000

const GITHUB_AVATAR_MAX_BYTES = 250_000

async function embedImageOrNull(url: string): Promise<string | null> {
  if (!url.startsWith("https://")) return null
  try {
    return (await urlToDataUriDirect(url, { maxBytes: GITHUB_AVATAR_MAX_BYTES })).dataUri
  } catch {
    return null
  }
}

// Mapeamento de seções para permissões necessárias
const SECTION_PERMISSIONS: Record<string, string[]> = {
  stargazers: ["read:user"],
  top_repositories: ["read:user"],
  star_lists: ["read:user"],
  sponsors: ["read:user"],
  sponsorships: ["read:user"],
  featured_repositories: ["read:user", "public_repo"],
  repository_contributors: ["read:user", "public_repo"],
  people: ["read:user", "followers"],
}

/** Sections that list repositories, some of which may belong to an organization that denies the token. */
const REPOSITORY_LISTS = ["favorite_languages", "starred_repositories", "top_repositories"]

/**
 * Whether a repository may appear on the card. The card is public, so a private
 * repository shows only when the user turned on "Include private repositories".
 * Without this, a token with the repo scope put private names on the card in the
 * sections that do not query by privacy.
 */
function shownOnCard(repo: { isPrivate?: boolean } | null, config: GithubConfig): boolean {
  return repo !== null && (!repo.isPrivate || Boolean(config.repositories_use_private))
}

/**
 * Normaliza uma URL de repositório do GitHub para o formato owner/repo
 * Aceita tanto "owner/repo" quanto "https://github.com/owner/repo"
 */
function normalizeRepoUrl(repoUrl: string): { owner: string; repo: string } | null {
  const trimmed = repoUrl.trim()

  // Se já está no formato owner/repo
  if (!trimmed.includes("://")) {
    const parts = trimmed.split("/").filter(Boolean)
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return {
        owner: parts[0],
        repo: parts[1],
      }
    }
    return null
  }

  // Se é uma URL completa, extrair owner/repo
  try {
    const url = new URL(trimmed)
    // Aceita github.com ou www.github.com
    if (url.hostname === "github.com" || url.hostname === "www.github.com") {
      const pathParts = url.pathname.split("/").filter(Boolean)
      if (pathParts.length >= 2 && pathParts[0] && pathParts[1]) {
        return {
          owner: pathParts[0],
          repo: pathParts[1],
        }
      }
    }
  } catch {
    // URL inválida, tentar parse manual
  }

  return null
}

// Função helper para detectar erros de permissão
function isPermissionError(error: any): boolean {
  if (error instanceof GraphqlResponseError) {
    return (
      error.errors?.some(
        (e: any) =>
          e.type === "FORBIDDEN" ||
          e.message?.includes("permission") ||
          e.message?.includes("insufficient_scope") ||
          e.message?.includes("Resource not accessible")
      ) || false
    )
  }

  const errorMessage = error?.message || error?.toString() || ""
  return (
    errorMessage.includes("FORBIDDEN") ||
    errorMessage.includes("permission") ||
    errorMessage.includes("insufficient_scope") ||
    errorMessage.includes("Resource not accessible")
  )
}

// A rejected token: every section fails the same way, so it is not a per-section
// permission problem (it used to be treated as one).
function isAuthError(error: unknown): boolean {
  const e = error as { status?: number; response?: { status?: number }; message?: string } | null | undefined
  return e?.status === 401 || e?.response?.status === 401 || /Bad credentials/i.test(e?.message ?? String(error))
}

// Função helper para obter mensagem de erro de permissão
function getPermissionErrorMessage(section: string, error: unknown): string {
  // The scopes are right here, and creating the token again would not help
  if (/\bSAML\b/.test((error as Error)?.message ?? "")) {
    return (
      `The "${section}" section needs a token authorized for the organization's single sign-on. ` +
      "On GitHub, open Settings > Developer settings > Tokens (classic) and use Configure SSO on your token."
    )
  }
  const permissions = SECTION_PERMISSIONS[section] || []
  const permissionList = permissions.length > 0 ? `these scopes: ${permissions.join(", ")}` : "more permissions"

  return `The "${section}" section needs ${permissionList}. Check the scopes of your classic token.`
}

// The repository or user asked for is not there: deleted, renamed or never existed.
function isNotFoundError(error: unknown): boolean {
  if (error instanceof GraphqlResponseError) return hasOnlyErrorsOf(error, ["NOT_FOUND"])
  return (error as { status?: number } | null | undefined)?.status === 404
}

function hasOnlyErrorsOf(error: GraphqlResponseError<unknown>, types: string[]): boolean {
  return Boolean(error.errors?.length) && error.errors!.every((e) => types.includes(e.type))
}

/**
 * The same client, except that it returns what GitHub answered when all it left out were
 * items of a list.
 *
 * Octokit throws on any `errors`, even with the rest of the data beside them. One starred
 * repository that is gone, or one repository of an organization the token has no access to
 * (SAML answers FORBIDDEN), would then keep the card from updating for good. `types` are the
 * errors to accept. An error about the section itself, or any other kind (rate limit,
 * timeout), still throws.
 */
function acceptingMissingItems(
  client: ReturnType<typeof graphql.defaults>,
  types: string[]
): ReturnType<typeof graphql.defaults> {
  const ask = async (query: string, variables?: Record<string, unknown>) => {
    try {
      return await client(query, variables)
    } catch (error) {
      if (!(error instanceof GraphqlResponseError) || !error.data || !hasOnlyErrorsOf(error, types)) throw error
      const answered = Object.values(error.data).every((root) => root !== null)
      // A list index in the path: GitHub is talking about one item, not the section.
      const aboutItems = error.errors!.every((e) => (e.path ? e.path.some((key) => typeof key === "number") : answered))
      if (!aboutItems) throw error
      return error.data
    }
  }
  return Object.assign(ask, { defaults: client.defaults, endpoint: client.endpoint }) as typeof client
}

/**
 * Why a section failed, for the dashboard's last_error. Octokit's message for an HTTP error
 * is the body GitHub sent, a whole HTML page on a 502, so this names the status instead.
 */
function sectionFailure(section: string, error: unknown): Error {
  const { response, message = String(error) } = error as { response?: { status?: number }; message?: string }
  const rateLimit = /rate limit/i.test(message) ? " (rate limit exceeded)" : ""
  const reason = response?.status ? `HTTP ${response.status}${rateLimit}` : message
  return new Error(`GitHub request failed for the "${section}" section: ${reason}`)
}

interface GraphQLResponse {
  user: {
    name?: string | null
    login?: string
    avatarUrl?: string
    createdAt?: string
    bio?: string
    location?: string
    company?: string
    websiteUrl?: string
    twitterUsername?: string
    followers?: {
      totalCount: number
      nodes?: Array<{
        login: string
        name: string | null
        avatarUrl: string
      }>
    }
    following?: {
      totalCount: number
    }
    languages?: {
      nodes: any[]
    }
    repositories?: {
      nodes: any[]
      totalDiskUsage: number
    }
    contributionsCollection?: {
      totalCommitContributions: number
      totalRepositoriesWithContributedCommits: number
      totalPullRequestContributions: number
      totalPullRequestReviewContributions: number
      totalIssueContributions: number
      restrictedContributionsCount: number
      contributionCalendar?: {
        totalContributions: number
        weeks: {
          contributionDays: {
            color: string
            contributionCount: number
            date: string
            weekday: number
          }[]
        }[]
      }
      commitContributionsByRepository?: Array<{
        repository: {
          name: string
          nameWithOwner: string
          url: string
        }
        contributions: {
          totalCount: number
        }
      }>
    }
    repositoriesContributedTo?: {
      totalCount: number
    }
    starredRepositories?: {
      totalCount: number
      nodes: any[]
    }
    gists?: {
      totalCount: number
      nodes: any[]
    }
    topRepositories?: {
      nodes: any[]
    }
    sponsorshipsAsSponsor?: {
      totalCount: number
      nodes: Array<{
        sponsorable: {
          login: string
          name: string | null
          avatarUrl: string
        }
        tier: {
          name: string
          monthlyPriceInDollars: number
        } | null
      }>
    }
    sponsors?: {
      totalCount: number
      nodes: Array<{
        login: string
        name: string | null
        avatarUrl: string
      }>
    }
    [key: string]: any
  }
}

/**
 * Busca dados do GitHub
 *
 * @param config - Configuração do plugin
 * @param dev - Modo desenvolvimento (usa dados mock, ignora token)
 * @param pat - GitHub Classic Token do usuário (obrigatório em produção)
 */
export async function fetchGithubData(
  config: GithubConfig,
  dev = false,
  pat?: string // Classic Token
): Promise<GithubData> {
  const { username, sections } = config

  // Development mode - return mock data
  if (dev) {
    const mock = await getMockGithubData()
    // The mock is all of 2025: the isometric calendar ends on its last day, as a fetched one
    // ends today.
    const window = isocalendarWindow(duration(config), newestDay(mock))
    const isocalendar = { start: window.start, end: window.end, days: isocalendarFromCalendar(mock.calendar, window)! }
    // The mock is one fixed year. For last_6_months, answer like the fetch does: its last six
    // months and their total. The preview showed the mock's figure for the year (844) under
    // "in the last 6 months".
    return config.calendar_year_mode === "last_6_months"
      ? { ...mock, isocalendar, calendar: lastSixMonthsOf(mock.calendar.weeks) }
      : { ...mock, isocalendar }
  }

  // Validate Classic Token and username
  // Classic Token must be configured by user
  // Don't use environment variables - this doesn't work for multi-tenant
  if (!pat) {
    throw new Error("GitHub Classic Token is required. " + "Please configure it in your profile settings.")
  }

  const githubToken = pat

  if (!username) {
    throw new Error("GitHub username is required")
  }

  const data: Partial<GithubData> = {}
  const warnings: GithubData["warnings"] = []

  // One budget for every GitHub call of this generation. Octokit had no timeout (the
  // installed @octokit/request only takes a signal), so one hung call held the card
  // past the 60 s after which the dashboard gives up on it.
  const budget = AbortSignal.timeout(GITHUB_BUDGET_MS)

  // Configure GraphQL and REST clients with Classic Token
  const octokitGraphql = graphql.defaults({
    headers: {
      authorization: `token ${githubToken}`,
    },
    request: { signal: budget },
  })
  const graphqlClient = acceptingMissingItems(octokitGraphql, ["NOT_FOUND"])
  // For the lists of repositories and people, which draw the items the token may read.
  const lenientClient = acceptingMissingItems(octokitGraphql, ["NOT_FOUND", "FORBIDDEN"])

  const rest = new Octokit({
    auth: githubToken,
    request: { signal: budget },
  })

  // repositories and favorite_license read the same pages: fetched once for both.
  let ownedRepositories: Promise<OwnedRepositories> | undefined

  try {
    // Process each requested section. The isometric calendar goes last, to reuse the days
    // the calendar section fetched.
    const ordered = [...sections.filter((s) => s !== "isocalendar"), ...sections.filter((s) => s === "isocalendar")]
    for (const section of ordered) {
      try {
        // Code habits uses REST API, not GraphQL
        if (section === "code_habits") {
          const codeHabitsResult = await processCodeHabitsData(rest, username, 90, config.code_habits_timezone)
          data.codeHabits = codeHabitsResult.data
          if (codeHabitsResult.warning) {
            warnings.push({
              type: codeHabitsResult.warning.type,
              message: codeHabitsResult.warning.message,
              section: "code_habits",
            })
          }
          continue
        }

        // Gists pode usar REST API como fallback
        if (section === "gists") {
          try {
            await processGistsData(graphqlClient, rest, username, data)
          } catch (error: any) {
            console.warn(`Error fetching gists (GraphQL), trying REST API:`, error.message)
            // Fallback para REST API se GraphQL falhar. If REST fails too, the first error is the reason.
            await processGistsDataRest(rest, username, data).catch(() => {
              throw error
            })
          }
          continue
        }

        // People precisa de lógica especial (profile ou repository)
        if (section === "people") {
          await processPeopleData(lenientClient, config, data)
          continue
        }

        // Repository Contributors precisa de repositório específico
        if (section === "repository_contributors") {
          await processRepositoryContributorsData(lenientClient, rest, config, data)
          continue
        }

        // Featured Repositories precisa de URLs dos repositórios
        if (section === "featured_repositories") {
          await processFeaturedRepositoriesData(graphqlClient, config, data)
          continue
        }

        // The calendar asks GitHub for its own ranges. Through the generic query below it first
        // asked for the default year without a range, and threw the answer away.
        if (section === "calendar") {
          await processCalendarData(lenientClient, username, config, data)
          continue
        }

        if (section === "isocalendar") {
          data.isocalendar = await fetchIsocalendar(graphqlClient, username, config, data.calendar)
          continue
        }

        // Lines of code: REST contributor statistics per repository, retried while GitHub computes them
        if (section === "lines") {
          data.lines = await fetchLinesData(rest, graphqlClient, username, config)
          continue
        }

        if (section === "followup") {
          data.followup = await fetchFollowup(graphqlClient, username, config)
          continue
        }

        if (section === "star_lists") {
          data.starLists = await fetchStarLists(lenientClient, username, config)
          continue
        }

        // The repositories section draws the favorite license too.
        if (section === "repositories" || section === "favorite_license") {
          ownedRepositories ??= fetchOwnedRepositories(lenientClient, username, config)
          const owned = await ownedRepositories
          if (section === "repositories") {
            data.repositories = {
              totalCount: owned.totalCount,
              nodes: owned.nodes.map(({ licenseInfo: _license, ...counts }) => counts),
            }
            data.totalDiskUsage = owned.totalDiskUsage
            data.sponsoringCount = owned.sponsoringCount
          }
          data.favoriteLicense = favoriteLicenseOf(owned.nodes)
          continue
        }

        // Recent Activity - usa REST Events API
        if (section === "recent_activity") {
          await processRecentActivityData(rest, username, config, data)
          continue
        }

        // Notable Contributions - processar de commitContributionsByRepository
        if (section === "notable_contributions") {
          await processNotableContributionsData(lenientClient, username, config, data)
          continue
        }

        const query = SECTION_QUERIES[section as keyof typeof SECTION_QUERIES]
        if (!query) {
          console.warn(`Unknown section: ${section}`)
          continue
        }

        const client = REPOSITORY_LISTS.includes(section) ? lenientClient : graphqlClient
        const result = await client<GraphQLResponse>(query, { login: username })

        // Process data based on section
        switch (section) {
          case "profile": {
            if (!result.user.login || !result.user.avatarUrl || !result.user.createdAt) {
              throw new Error("Missing required user data")
            }
            // Convert avatarUrl to base64 to work in SVGs
            const avatarUrlBase64 =
              result.user.avatarUrl &&
              (result.user.avatarUrl.startsWith("http://") || result.user.avatarUrl.startsWith("https://"))
                ? await embedImageOrNull(result.user.avatarUrl)
                : null

            data.user = {
              // GitHub answers null for an account that never filled in a display name,
              // and shows the username in its place.
              name: result.user.name || result.user.login,
              login: result.user.login,
              avatarUrl: avatarUrlBase64,
              createdAt: result.user.createdAt,
              followers: result.user.followers?.totalCount || 0,
              following: result.user.following?.totalCount || 0,
              repositories: { totalCount: result.user.repositories?.nodes?.length || 0 },
              contributionCalendar: {
                totalContributions: result.user.contributionsCollection?.contributionCalendar?.totalContributions || 0,
                weeks: result.user.contributionsCollection?.contributionCalendar?.weeks || [],
              },
              repositoriesContributedTo: result.user.repositoriesContributedTo?.totalCount || 0,
            }
            break
          }

          case "favorite_languages":
            data.languages = processLanguagesData(result, config)
            break

          case "activity":
            data.activity = processActivityData(result)
            break

          case "starred_repositories":
            data.starredRepositories = processStarredRepositoriesData(result, config)
            break

          case "top_repositories":
            data.topRepositories = processTopRepositoriesData(result, config)
            // Calcular stargazers total
            if (data.topRepositories) {
              const totalStars = data.topRepositories.reduce((sum, repo) => sum + repo.stargazerCount, 0)
              data.stargazers = {
                totalCount: totalStars,
                repositories: data.topRepositories,
              }
            }
            break

          case "introduction":
            data.introduction = {
              bio: result.user.bio || undefined,
              location: result.user.location || undefined,
              company: result.user.company || undefined,
              websiteUrl: result.user.websiteUrl || undefined,
              twitterUsername: result.user.twitterUsername || undefined,
            }
            break

          case "sponsorships": {
            const sponsorships = result.user.sponsorshipsAsSponsor
            const sponsorshipsNodes = await Promise.all(
              (sponsorships?.nodes || []).filter(Boolean).map(async (sponsorship: any) => {
                const avatarUrl = sponsorship.sponsorable?.avatarUrl || ""
                const avatarUrlBase64 =
                  avatarUrl && (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"))
                    ? await embedImageOrNull(avatarUrl)
                    : null
                return {
                  sponsorable: {
                    login: sponsorship.sponsorable?.login || "",
                    name: sponsorship.sponsorable?.name || null,
                    avatarUrl: avatarUrlBase64,
                  },
                  tier: sponsorship.tier
                    ? {
                        name: sponsorship.tier.name,
                        monthlyPriceInDollars: sponsorship.tier.monthlyPriceInDollars,
                      }
                    : null,
                }
              })
            )
            data.sponsorships = {
              totalCount: sponsorships?.totalCount || 0,
              nodes: sponsorshipsNodes,
            }
            break
          }

          case "sponsors": {
            const sponsors = result.user.sponsors
            const sponsorsNodes = await Promise.all(
              (sponsors?.nodes || []).filter(Boolean).map(async (sponsor: any) => {
                const avatarUrl = sponsor.avatarUrl || ""
                const avatarUrlBase64 =
                  avatarUrl && (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"))
                    ? await embedImageOrNull(avatarUrl)
                    : null
                return {
                  login: sponsor.login || "",
                  name: sponsor.name || null,
                  avatarUrl: avatarUrlBase64,
                  tier: null, // TODO: pegar tier do sponsor
                }
              })
            )
            data.sponsors = {
              totalCount: sponsors?.totalCount || 0,
              nodes: sponsorsNodes,
            }
            break
          }
        }
      } catch (sectionError: any) {
        // A revoked token and a token without the scope a section needs used to be
        // handled alike: the section's data was set to empty and only console.warn
        // said why. The card then shipped as blank space -- with a revoked PAT, every
        // section of it -- with hasErrors=false, so the dashboard published it over
        // the last good one. Thrown, they reach pluginErrors: the dashboard keeps the
        // previous card and shows this message as the reason.
        if (isAuthError(sectionError)) {
          throw new Error(
            "GitHub rejected the token (401 Bad credentials): it is invalid, expired or revoked. " +
              "Create a new classic token and update it in your profile settings."
          )
        }
        if (isPermissionError(sectionError)) {
          throw new Error(getPermissionErrorMessage(section, sectionError))
        }

        // Everything else (network, rate limit, 5xx, timeout) too. Only the profile section
        // used to be fatal: any other came back empty, and the card replaced the last good
        // one with 0 contributions, or with nothing at all.
        throw sectionFailure(section, sectionError)
      }
    }

    // Add warnings to data if any
    if (warnings.length > 0) {
      data.warnings = warnings
    }

    return data as GithubData
  } catch (error) {
    console.error(`Error fetching GitHub data:`, error)
    throw error
  }
}

/**
 * Processa dados de linguagens
 */
function processLanguagesData(result: GraphQLResponse, config: GithubConfig): GithubData["languages"] {
  const languagesMap = new Map<string, { color: string; size: number }>()

  result.user.repositories?.nodes.forEach((repo: any) => {
    if (!shownOnCard(repo, config)) return
    if (repo.languages?.edges) {
      repo.languages.edges.forEach((edge: any) => {
        const current = languagesMap.get(edge.node.name) || {
          color: edge.node.color,
          size: 0,
        }
        languagesMap.set(edge.node.name, {
          color: edge.node.color,
          size: current.size + edge.size,
        })
      })
    }
  })

  return Array.from(languagesMap.entries())
    .map(([name, data]) => ({
      name,
      color: data.color,
      size: data.size,
    }))
    .sort((a, b) => b.size - a.size)
}

/**
 * Processa dados de atividade
 */
function processActivityData(result: GraphQLResponse): GithubData["activity"] {
  const { user } = result
  return {
    totalCommitContributions: user.contributionsCollection?.totalCommitContributions || 0,
    totalRepositoriesWithContributedCommits: user.contributionsCollection?.totalRepositoriesWithContributedCommits || 0,
    totalPullRequestContributions: user.contributionsCollection?.totalPullRequestContributions || 0,
    totalPullRequestReviewContributions: user.contributionsCollection?.totalPullRequestReviewContributions || 0,
    totalIssueContributions: user.contributionsCollection?.totalIssueContributions || 0,
    restrictedContributionsCount: user.contributionsCollection?.restrictedContributionsCount || 0,
    repositoriesContributedTo: user.repositoriesContributedTo?.totalCount || 0,
    issueComments: user.issueComments?.totalCount || 0,
    organizations: user.organizations?.totalCount || 0,
    following: user.following?.totalCount || 0,
    sponsorshipsAsSponsor: user.sponsorshipsAsSponsor?.totalCount || 0,
    starredRepositories: user.starredRepositories?.totalCount || 0,
    watching: user.watching?.totalCount || 0,
    pullRequests: user.pullRequests?.totalCount || 0,
    issues: user.issues?.totalCount || 0,
    gists: user.gists?.totalCount || 0,
  }
}

type FollowupSearch = "issuesOpen" | "issuesClosed" | "prOpen" | "prDraft" | "prMerged" | "prClosed"

/**
 * The search behind each count of the followup section. The six are disjoint and cover
 * every issue and pull request: a pull request is open (not a draft), an open draft, merged,
 * or closed without merging (a closed draft included). lowlighter/metrics counted a draft of
 * any state as a draft and left closed drafts out of closed; here "draft" means open.
 *
 * - `created`: what the user opened anywhere (`author:`); `repositories`: everything opened
 *   on the user's own repositories, by anyone (`user:`).
 * - `is:public` unless the card includes private repositories: with the `repo` scope, search
 *   counts what the token can see, and a public card showed 665 pull requests for 366
 *   public ones (LucasHenriqueDiniz, 18/11/2026).
 * - `archived:false` when archived repositories are left out.
 */
export function followupSearches(username: string, config: GithubConfig): Record<FollowupSearch, string> {
  const who = config.followup_scope === "repositories" ? `user:${username}` : `author:${username}`
  const scope = [
    who,
    config.repositories_use_private ? "" : "is:public",
    config.followup_include_archived === false ? "archived:false" : "",
  ]
    .filter(Boolean)
    .join(" ")
  return {
    issuesOpen: `${scope} is:issue is:open`,
    issuesClosed: `${scope} is:issue is:closed`,
    prOpen: `${scope} is:pr is:open draft:false`,
    prDraft: `${scope} is:pr is:open draft:true`,
    prMerged: `${scope} is:pr is:merged`,
    prClosed: `${scope} is:pr is:closed is:unmerged`,
  }
}

/** Issues and pull requests by state: one GraphQL call, six search counts. */
async function fetchFollowup(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  username: string,
  config: GithubConfig
): Promise<NonNullable<GithubData["followup"]>> {
  const result = await graphqlClient<Record<FollowupSearch, { issueCount: number }>>(
    FOLLOWUP_QUERY,
    followupSearches(username, config)
  )
  const count = (search: FollowupSearch) => result[search]?.issueCount ?? 0
  return {
    scope: config.followup_scope === "repositories" ? "repositories" : "created",
    issues: { open: count("issuesOpen"), closed: count("issuesClosed") },
    pullRequests: {
      open: count("prOpen"),
      draft: count("prDraft"),
      merged: count("prMerged"),
      closed: count("prClosed"),
    },
  }
}

/**
 * Pages of 100 repositories the repositories and favorite_license sections read, the most
 * starred first. A page takes about 1.5 s, and the card shares a 45 s budget with code habits
 * (up to 30 s): five pages cover every repository of all but a few users (sindresorhus has
 * 1132), and past them the stars, forks and watchers left out are those of the least starred.
 */
const MAX_REPOSITORY_PAGES = 5

type OwnedRepository = GithubData["repositories"]["nodes"][number] & { licenseInfo: { name: string } | null }

interface OwnedRepositories {
  /** Every repository the user owns that the card counts, not only the pages read. */
  totalCount: number
  totalDiskUsage: number
  sponsoringCount: number
  nodes: OwnedRepository[]
}

interface RepositoriesPage {
  user: {
    repositories: {
      totalCount: number
      totalDiskUsage: number
      pageInfo: { hasNextPage: boolean; endCursor: string | null }
      nodes: Array<OwnedRepository | null>
    }
    sponsorshipsAsSponsor: { totalCount: number }
  } | null
}

/**
 * The user's own repositories, not forks; private ones only when the card includes them.
 * They used to be the first 100 by update date, so the totals left out the rest and the
 * title said 100 for a user with 258.
 */
async function fetchOwnedRepositories(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  username: string,
  config: GithubConfig
): Promise<OwnedRepositories> {
  const nodes: OwnedRepository[] = []
  let after: string | null = null
  let totals = { totalCount: 0, totalDiskUsage: 0, sponsoringCount: 0 }

  for (let page = 0; page < MAX_REPOSITORY_PAGES; page++) {
    const result: RepositoriesPage = await graphqlClient<RepositoriesPage>(REPOSITORIES_QUERY, {
      login: username,
      // Unset asks for every repository the token can see
      privacy: config.repositories_use_private ? undefined : "PUBLIC",
      after,
    })
    if (!result.user) throw new Error(`GitHub has no user ${username}`)
    const { repositories, sponsorshipsAsSponsor } = result.user
    totals = {
      totalCount: repositories.totalCount,
      totalDiskUsage: repositories.totalDiskUsage,
      sponsoringCount: sponsorshipsAsSponsor.totalCount,
    }
    for (const repo of repositories.nodes) {
      if (repo) nodes.push(repo)
    }
    if (!repositories.pageInfo.hasNextPage || !repositories.pageInfo.endCursor) break
    after = repositories.pageInfo.endCursor
  }

  return { ...totals, nodes }
}

/** The license the most of these repositories use, and how many use it. */
function favoriteLicenseOf(repositories: OwnedRepository[]): GithubData["favoriteLicense"] {
  const total = repositories.length
  const licenses = repositories.flatMap((repo) => (repo.licenseInfo ? [repo.licenseInfo.name] : []))

  const licenseCount = new Map<string, number>()
  licenses.forEach((license) => {
    licenseCount.set(license, (licenseCount.get(license) || 0) + 1)
  })

  let favoriteLicense = "No License"
  let maxCount = 0

  licenseCount.forEach((count, license) => {
    if (count > maxCount) {
      maxCount = count
      favoriteLicense = license
    }
  })

  return {
    name: favoriteLicense,
    count: maxCount,
    total,
  }
}

interface StarListsAnswer {
  user: {
    lists: {
      nodes: Array<{
        name: string
        description: string | null
        isPrivate: boolean
        items: {
          totalCount: number
          // A list holds only repositories today; anything else comes back as {}.
          nodes: Array<
            Partial<NonNullable<GithubData["starLists"]>[number]["repositories"][number]> & {
              isPrivate?: boolean
            }
          >
        }
      } | null>
    }
  } | null
}

/** Repositories of a list the card draws. */
const STAR_LIST_REPOSITORIES = 5

/**
 * The user's public star lists, in GitHub's order. A private list stays off the public card,
 * and so does a private repository in a list unless the card includes private repositories.
 * The section used to draw nothing: the fetch never asked GitHub for the lists.
 */
async function fetchStarLists(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  username: string,
  config: GithubConfig
): Promise<NonNullable<GithubData["starLists"]>> {
  const result = await graphqlClient<StarListsAnswer>(STAR_LISTS_QUERY, { login: username })
  if (!result.user) throw new Error(`GitHub has no user ${username}`)

  return result.user.lists.nodes.flatMap((list) => {
    if (!list || list.isPrivate) return []
    const repositories = list.items.nodes.filter((item) => typeof item?.nameWithOwner === "string")
    const shown = repositories.filter((repo) => shownOnCard(repo, config))
    return [
      {
        name: list.name,
        description: list.description || null,
        // The list's size, less the private repositories found among those read
        totalCount: list.items.totalCount - (repositories.length - shown.length),
        repositories: shown.slice(0, STAR_LIST_REPOSITORIES).map((repo) => ({
          name: repo.name ?? "",
          nameWithOwner: repo.nameWithOwner ?? "",
          url: repo.url ?? "",
          stargazerCount: repo.stargazerCount ?? 0,
        })),
      },
    ]
  })
}

/**
 * Processa dados de repositórios favoritados
 */
function processStarredRepositoriesData(
  result: GraphQLResponse,
  config: GithubConfig
): GithubData["starredRepositories"] {
  const starred = result.user.starredRepositories
  if (!starred) {
    return { totalCount: 0, nodes: [] }
  }
  const shown = (starred.nodes || []).filter((repo: any) => shownOnCard(repo, config))

  return {
    totalCount: starred.totalCount || 0,
    nodes: shown.map((repo: any) => ({
      name: repo.name,
      nameWithOwner: repo.nameWithOwner,
      description: repo.description,
      url: repo.url,
      stargazerCount: repo.stargazerCount || 0,
      forkCount: repo.forkCount || 0,
      primaryLanguage: repo.primaryLanguage || null,
      updatedAt: repo.updatedAt,
    })),
  }
}

/**
 * Processa dados de gists (GraphQL)
 */
async function processGistsData(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  rest: Octokit,
  username: string,
  data: Partial<GithubData>
): Promise<void> {
  const query = SECTION_QUERIES.gists
  const result = await graphqlClient<GraphQLResponse>(query, { login: username })

  const gists = result.user.gists
  if (!gists) {
    data.gists = { totalCount: 0, nodes: [] }
    return
  }

  data.gists = {
    totalCount: gists.totalCount || 0,
    nodes: (gists.nodes || []).filter(Boolean).map((gist: any) => ({
      name: gist.name || "Untitled",
      description: gist.description,
      url: gist.url,
      files: (gist.files || []).map((file: any) => ({
        name: file.name,
        language: file.language?.name || null,
      })),
      updatedAt: gist.updatedAt,
      stargazerCount: gist.stargazerCount || 0,
    })),
  }
}

/**
 * Processa dados de gists (REST API fallback)
 */
async function processGistsDataRest(rest: Octokit, username: string, data: Partial<GithubData>): Promise<void> {
  const response = await rest.gists.listForUser({
    username,
    per_page: 20,
  })

  data.gists = {
    totalCount: response.data.length,
    nodes: response.data.map((gist) => ({
      name: Object.keys(gist.files || {})[0] || "Untitled",
      description: gist.description,
      url: gist.html_url,
      files: Object.values(gist.files || {}).map((file: any) => ({
        name: file.filename,
        language: file.language || null,
      })),
      updatedAt: gist.updated_at,
      stargazerCount: 0, // Não disponível na REST API básica
    })),
  }
}

/**
 * Processa dados de top repositórios
 */
function processTopRepositoriesData(result: GraphQLResponse, config: GithubConfig): GithubData["topRepositories"] {
  const topRepos = result.user.topRepositories
  if (!topRepos || !topRepos.nodes) {
    return []
  }

  // Filtrar nulls (alguns repositórios podem retornar null se não tiverem permissão)
  return topRepos.nodes
    .filter((repo: any) => shownOnCard(repo, config))
    .map((repo: any) => ({
      name: repo.name,
      nameWithOwner: repo.nameWithOwner || repo.name,
      description: repo.description,
      url: repo.url,
      stargazerCount: repo.stargazerCount || 0,
      forkCount: repo.forkCount || 0,
      primaryLanguage: repo.primaryLanguage || null,
      updatedAt: repo.updatedAt,
    }))
}

/**
 * The range one calendar query asks GitHub for. GitHub answers exactly that range, across
 * the new year if it falls in between, and caps it at a year.
 *
 * `last_6_months` runs from six months before today (UTC midnight) to now. Asking for the
 * current year instead lost the months before January in the first half of the year, and
 * drew the days up to December 31 as empty future weeks.
 */
function calendarRange(yearMode: string, year: number, now: Date): { from: Date; to: Date } {
  if (yearMode === "last_6_months") {
    return { from: new Date(`${lastSixMonthsStart(now)}T00:00:00Z`), to: now }
  }
  return { from: new Date(`${year}-01-01T00:00:00Z`), to: new Date(`${year}-12-31T23:59:59Z`) }
}

/** The last six months of a calendar, from six months before its newest day, and their total. */
function lastSixMonthsOf(weeks: ContributionWeek[]): GithubData["calendar"] {
  const from = firstDayOfLastSixMonths(weeks)
  const kept = weeks
    .map((week) => ({ ...week, contributionDays: week.contributionDays.filter((day) => day.date >= from) }))
    .filter((week) => week.contributionDays.length > 0)
  const totalContributions = kept
    .flatMap((week) => week.contributionDays)
    .reduce((sum, day) => sum + day.contributionCount, 0)
  return { totalContributions, weeks: kept }
}

/** The newest day of the mock's calendar that is not after today. */
function newestDay(mock: GithubData): string {
  const today = new Date().toISOString().slice(0, 10)
  let newest = ""
  for (const week of mock.calendar.weeks) {
    for (const day of week.contributionDays) if (day.date > newest && day.date <= today) newest = day.date
  }
  return newest || today
}

/**
 * The isometric calendar's days, up to today (UTC). From the calendar section when it
 * fetched all of them (no request), else in one query: the window is at most a year.
 */
async function fetchIsocalendar(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  username: string,
  config: GithubConfig,
  calendar: GithubData["calendar"] | undefined,
  now: Date = new Date()
): Promise<GithubData["isocalendar"]> {
  const window = isocalendarWindow(duration(config), now.toISOString().slice(0, 10))
  const reused = isocalendarFromCalendar(calendar, window)
  if (reused) return { start: window.start, end: window.end, days: reused }

  const result = await graphqlClient<GraphQLResponse>(SECTION_QUERIES.calendar, {
    login: username,
    from: `${window.from}T00:00:00Z`,
    to: `${window.end}T23:59:59Z`,
  })
  const weeks = result.user.contributionsCollection?.contributionCalendar?.weeks ?? []
  // GitHub answers the range asked; a day it left out counts as one without contributions.
  const known = new Map(weeks.flatMap((w) => w.contributionDays).map((d) => [d.date, d.contributionCount]))
  const days: NonNullable<GithubData["isocalendar"]>["days"] = []
  for (let ms = Date.parse(`${window.from}T00:00:00Z`); ms <= Date.parse(`${window.end}T00:00:00Z`); ms += 86_400_000) {
    const date = new Date(ms).toISOString().slice(0, 10)
    days.push({ date, count: known.get(date) ?? 0 })
  }
  return { start: window.start, end: window.end, days }
}

/**
 * Processa dados do Calendar com suporte a múltiplos anos
 */
async function processCalendarData(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  username: string,
  config: GithubConfig,
  data: Partial<GithubData>
): Promise<void> {
  const yearMode = config.calendar_year_mode || "current_year"
  const maxYears = Math.max(config.calendar_full_max_years || 5, 1)
  const now = new Date()
  const currentYear = now.getFullYear()

  // Determinar quais anos buscar
  let yearsToFetch: number[] = []
  if (yearMode === "current_year") {
    yearsToFetch = [currentYear]
  } else if (yearMode === "last_year") {
    yearsToFetch = [currentYear - 1]
  } else if (yearMode === "last_6_months") {
    // Uma consulta só, de seis meses atrás até agora (ver calendarRange)
    yearsToFetch = [currentYear]
  } else if (yearMode === "full") {
    // Buscar até maxYears anos, começando do ano atual e indo para trás
    for (let i = 0; i < maxYears; i++) {
      const year = currentYear - i
      if (year >= 2000) {
        yearsToFetch.push(year)
      }
    }
  } else {
    // Fallback para current_year
    yearsToFetch = [currentYear]
  }

  const query = SECTION_QUERIES.calendar
  const calendarYears: Array<{ year: number; totalContributions: number; weeks: ContributionWeek[] }> = []
  let totalContributions = 0
  let allWeeks: ContributionWeek[] = []

  // Buscar dados para cada ano. A year that fails fails the section: skipped, its days were
  // left out of the total, and with no year at all the card said 0 contributions.
  for (const year of yearsToFetch) {
    const { from: fromDate, to: toDate } = calendarRange(yearMode, year, now)

    const result = await graphqlClient<GraphQLResponse>(query, {
      login: username,
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
    })

    const calendar = result.user?.contributionsCollection?.contributionCalendar
    if (!calendar) throw new Error("GitHub answered without the contribution calendar")

    const yearContributions = calendar.totalContributions || 0
    const yearWeeks = calendar.weeks || []

    totalContributions += yearContributions
    allWeeks = [...allWeeks, ...yearWeeks]

    calendarYears.push({
      year,
      totalContributions: yearContributions,
      weeks: yearWeeks,
    })
  }

  // last_6_months já vem do GitHub só com os últimos 6 meses (calendarRange)
  data.calendar = {
    totalContributions,
    weeks: allWeeks,
    // Para last_6_months, não setar years (sempre undefined)
    // Para full mode com múltiplos anos, setar years
    years: yearMode === "last_6_months" ? undefined : calendarYears.length > 1 ? calendarYears : undefined,
  }
}

/**
 * Processa dados de People (followers ou repository people)
 */
async function processPeopleData(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  config: GithubConfig,
  data: Partial<GithubData>
): Promise<void> {
  const peopleType = config.people_type || "profile"
  const max = config.people_max || 10

  if (peopleType === "profile") {
    // Buscar followers
    const query = FOLLOWERS_QUERY
    const result = await graphqlClient<GraphQLResponse>(query, {
      login: config.username,
      max,
    })

    const followers = result.user.followers
    const followersNodes = await Promise.all(
      (followers?.nodes || []).filter(Boolean).map(async (follower: any) => {
        const avatarUrl = follower.avatarUrl || ""
        const avatarUrlBase64 =
          avatarUrl && (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"))
            ? await embedImageOrNull(avatarUrl)
            : null
        return {
          login: follower.login || "",
          name: follower.name || null,
          avatarUrl: avatarUrlBase64,
        }
      })
    )
    data.people = {
      type: "profile",
      totalCount: followers?.totalCount || 0,
      nodes: followersNodes,
    }
  } else {
    // Buscar people do repositório (stargazers)
    const repo = config.people_repository
    if (!repo) {
      data.people = { type: "repository", totalCount: 0, nodes: [] }
      return
    }

    const normalized = normalizeRepoUrl(repo)
    if (!normalized) {
      console.warn(
        `Invalid repository URL format: ${repo}. Expected format: owner/repo or https://github.com/owner/repo`
      )
      data.people = { type: "repository", totalCount: 0, nodes: [] }
      return
    }

    const { owner, repo: repoName } = normalized

    const query = REPOSITORY_STARGAZERS_QUERY
    const result = await graphqlClient<any>(query, {
      owner,
      repo: repoName,
      max,
    }).catch((error) => {
      if (isNotFoundError(error)) return null
      throw error
    })

    const stargazers = result?.repository?.stargazers
    const stargazersNodes = await Promise.all(
    // Since 07/2026 GitHub lists them only to whoever administers the repository. To the others
    // it answers an empty list beside the real count, and the section vanished from the card.
    if (result?.repository?.stargazerCount > 0 && !stargazers?.nodes?.length) {
      throw new Error(
        "GitHub only lists who starred a repository to an account that administers it, and the account of your " +
          "token does not administer this one. Choose another repository, or set People to show your followers."
      )
    }
      (stargazers?.nodes || []).filter(Boolean).map(async (person: any) => {
        const avatarUrl = person.avatarUrl || ""
        const avatarUrlBase64 =
          avatarUrl && (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"))
            ? await embedImageOrNull(avatarUrl)
            : null
        return {
          login: person.login || "",
          name: person.name || null,
          avatarUrl: avatarUrlBase64,
        }
      })
    )
    data.people = {
      type: "repository",
      totalCount: stargazers?.totalCount || 0,
      nodes: stargazersNodes,
    }
  }
}

/**
 * Processa dados de Repository Contributors
 */
async function processRepositoryContributorsData(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  rest: Octokit,
  config: GithubConfig,
  data: Partial<GithubData>
): Promise<void> {
  const repo = config.repository_contributors_repository
  if (!repo) {
    data.repositoryContributors = []
    return
  }

  const normalized = normalizeRepoUrl(repo)
  if (!normalized) {
    console.warn(`Invalid repository URL format: ${repo}. Expected format: owner/repo or https://github.com/owner/repo`)
    data.repositoryContributors = []
    return
  }

  const { owner, repo: repoName } = normalized

  try {
    // Usar REST API (mais confiável para contributors)
    const response = await rest.repos.listContributors({
      owner,
      repo: repoName,
      per_page: config.repository_contributors_max || 10,
    })

    data.repositoryContributors = await Promise.all(
      // An empty repository answers 204, without a list
      (Array.isArray(response.data) ? response.data : []).map(async (contributor: any) => {
        const avatarUrl = contributor.avatar_url || ""
        const avatarUrlBase64 =
          avatarUrl && (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"))
            ? await embedImageOrNull(avatarUrl)
            : null
        return {
          login: contributor.login,
          name: contributor.name || null,
          avatarUrl: avatarUrlBase64,
          contributions: contributor.contributions || 0,
        }
      })
    )
  } catch {
    // Fallback para GraphQL se REST API falhar
    try {
      const query = REPOSITORY_CONTRIBUTORS_QUERY
      const result = await graphqlClient<any>(query, {
        owner,
        repo: repoName,
      })

      const history = result.repository?.defaultBranchRef?.target?.history?.nodes || []
      const contributorsMap = new Map<
        string,
        { login: string; name: string | null; avatarUrl: string; contributions: number }
      >()

      history.forEach((commit: any) => {
        const user = commit?.author?.user
        if (!user) return

        const login = user.login
        if (!login) return

        const current = contributorsMap.get(login) || {
          login,
          name: user.name || null,
          avatarUrl: user.avatarUrl || "",
          contributions: 0,
        }

        contributorsMap.set(login, {
          ...current,
          contributions: current.contributions + 1,
        })
      })

      const contributorsArray = Array.from(contributorsMap.values())
        .sort((a, b) => b.contributions - a.contributions)
        .slice(0, config.repository_contributors_max || 10)

      data.repositoryContributors = await Promise.all(
        contributorsArray.map(async (contributor) => {
          const avatarUrl = contributor.avatarUrl || ""
          const avatarUrlBase64 =
            avatarUrl && (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"))
              ? await embedImageOrNull(avatarUrl)
              : null
          return {
            ...contributor,
            avatarUrl: avatarUrlBase64,
          }
        })
      )
    } catch (graphqlError) {
      if (!isNotFoundError(graphqlError)) throw graphqlError
      console.warn(`Repository not found: ${repo}`)
      data.repositoryContributors = []
    }
  }
}

/**
 * Processa dados de Featured Repositories
 */
async function processFeaturedRepositoriesData(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  config: GithubConfig,
  data: Partial<GithubData>
): Promise<void> {
  const urls = config.featured_repositories_urls
  if (!urls) {
    data.featuredRepositories = []
    return
  }

  const repoList = urls
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean)
  const featuredRepos: GithubData["featuredRepositories"] = []
  let denied: unknown

  // Processar cada URL (até 20 URLs são permitidas)
  // Se uma URL estiver quebrada/inválida, ela é ignorada e o processo continua
  for (const repoUrl of repoList.slice(0, 20)) {
    const normalized = normalizeRepoUrl(repoUrl)
    if (!normalized) {
      console.warn(
        `Invalid repository URL format: ${repoUrl}. Expected format: owner/repo or https://github.com/owner/repo`
      )
      continue
    }

    const { owner, repo: repoName } = normalized

    try {
      const query = FEATURED_REPOSITORIES_QUERY
      const result = await graphqlClient<any>(query, {
        owner,
        repo: repoName,
      })

      const repo = result.repository
      if (repo) {
        featuredRepos.push({
          name: repo.name,
          nameWithOwner: repo.nameWithOwner,
          description: repo.description,
          url: repo.url,
          createdAt: repo.createdAt || new Date().toISOString(),
          stargazerCount: repo.stargazerCount || 0,
          forkCount: repo.forkCount || 0,
          issuesCount: repo.issues?.totalCount,
          pullRequestsCount: repo.pullRequests?.totalCount,
          primaryLanguage: repo.primaryLanguage || null,
          license: repo.licenseInfo
            ? {
                name: repo.licenseInfo.name,
                spdxId: repo.licenseInfo.spdxId,
              }
            : null,
        })
      } else {
        console.warn(`Repository not found: ${repoUrl}`)
      }
    } catch (error) {
      // A repository that is gone, or that the token may not read, leaves the others on the card
      if (isPermissionError(error)) denied = error
      else if (!isNotFoundError(error)) throw error
      console.warn(`Error fetching featured repository ${repoUrl}:`, (error as Error).message)
    }
  }

  // No repository to draw, and at least one refused: the token is why
  if (denied && featuredRepos.length === 0) throw denied

  // Mostrar apenas os repositórios que foram encontrados com sucesso
  data.featuredRepositories = featuredRepos
}

/**
 * Processa dados de Notable Contributions
 */
async function processNotableContributionsData(
  graphqlClient: ReturnType<typeof graphql.defaults>,
  username: string,
  config: GithubConfig,
  data: Partial<GithubData>
): Promise<void> {
  const query = RECENT_ACTIVITY_QUERY
  const result = await graphqlClient<GraphQLResponse>(query, { login: username })

  const contributions: GithubData["notableContributions"] = []
  // `user` is null when GitHub denied one of the repositories: the schema makes every level
  // above it non-null, so the whole answer goes with it. The card then leaves the section out.
  const commitContributions = result.user?.contributionsCollection?.commitContributionsByRepository || []

  commitContributions.forEach((contribution: any) => {
    if (contribution.contributions.totalCount > 0 && shownOnCard(contribution.repository, config)) {
      contributions.push({
        repository: contribution.repository.nameWithOwner,
        repositoryUrl: contribution.repository.url,
        contributions: contribution.contributions.totalCount,
        type: "commits",
      })
    }
  })

  data.notableContributions = contributions
    .sort((a, b) => b.contributions - a.contributions)
    .slice(0, config.notable_contributions_max || 10)
}

/**
 * Processa dados de Recent Activity usando REST Events API
 */
async function processRecentActivityData(
  rest: Octokit,
  username: string,
  config: GithubConfig,
  data: Partial<GithubData>
): Promise<void> {
  const max = config.recent_activity_max || 10
  const activities: GithubData["recentActivity"] = []

  // Fetch user's public events (últimos 30 dias, aproximadamente 3 páginas)
  const events: any[] = []
  for (let page = 1; page <= 3; page++) {
    try {
      const response = await rest.activity.listPublicEventsForUser({
        username,
        per_page: 100,
        page,
      })
      events.push(...response.data)
      // Se retornou menos de 100, não há mais páginas
      if (response.data.length < 100) break
    } catch (error) {
      // 404: usuário não tem eventos públicos. 422: past the last page GitHub serves.
      const status = (error as { status?: number }).status
      if (status !== 404 && status !== 422) throw error
      break
    }
  }

  // Filtrar apenas eventos do próprio usuário e dos últimos 30 dias
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const userEvents = events.filter(
    (event) =>
      event.actor?.login?.toLowerCase() === username.toLowerCase() &&
      event.created_at &&
      new Date(event.created_at) > thirtyDaysAgo
  )

  // Mapear eventos para atividades
  for (const event of userEvents.slice(0, max * 2)) {
    // Limitar para ter margem ao filtrar
    try {
      const repoName = event.repo?.name || ""
      const repoUrl = event.repo?.url ? `https://github.com/${event.repo.name}` : ""
      const createdAt = event.created_at

      switch (event.type) {
        case "PushEvent": {
          // Push com commits
          const payload = event.payload as any
          const commits = payload.commits || []
          const commitsCount = commits.length

          // Se só tem 1 commit, usar a mensagem do commit
          // Se tem vários, usar formato "X commits"
          let title: string
          if (commitsCount === 1 && commits[0]?.message) {
            title = commits[0].message.split("\n")[0] // Primeira linha
            if (title.length > 80) {
              title = title.substring(0, 77) + "..."
            }
          } else {
            title = `${commitsCount} commit${commitsCount > 1 ? "s" : ""}`
          }

          // Tentar pegar stats do push (pode não estar disponível)
          let filesChanged:
            | {
                files: number
                additions: number
                deletions: number
              }
            | undefined
          if (payload.size) {
            // A API pode retornar size (additions + deletions)
            // Mas não temos breakdown exato sem fazer requests adicionais
            filesChanged = {
              files: 0,
              additions: payload.size > 0 ? payload.size : 0,
              deletions: 0,
            }
          }

          // Link: se 1 commit, link do commit; se vários, link do compare
          let url = repoUrl
          if (commitsCount === 1 && commits[0]?.sha) {
            url = `${repoUrl}/commit/${commits[0].sha}`
          } else if (commitsCount > 1 && payload.before && payload.head) {
            url = `${repoUrl}/compare/${payload.before}...${payload.head}`
          }

          activities.push({
            type: "commit",
            title,
            repository: repoName,
            url,
            date: createdAt,
            filesChanged,
          })
          break
        }

        case "PullRequestEvent": {
          const payload = event.payload as any
          const pr = payload.pull_request
          const action = payload.action

          if (!pr) break

          let type: "pr" | "merged" = "pr"
          if (action === "closed" && pr.merged) {
            type = "merged"
          } else if (action !== "opened" && action !== "closed") {
            // Ignorar outros actions (synchronize, etc)
            break
          }

          const title = pr.title || `PR #${pr.number}`
          const prNumber = pr.number
          const url = pr.html_url || `${repoUrl}/pull/${prNumber}`

          activities.push({
            type,
            title: type === "merged" ? `#${prNumber} ${title}` : title,
            repository: repoName,
            url,
            date: createdAt,
            filesChanged:
              pr.additions && pr.deletions
                ? {
                    files: pr.changed_files || 0,
                    additions: pr.additions,
                    deletions: pr.deletions,
                  }
                : undefined,
          })
          break
        }

        case "IssuesEvent": {
          const payload = event.payload as any
          const issue = payload.issue
          const action = payload.action

          if (!issue || (action !== "opened" && action !== "closed")) break

          const title = issue.title || `Issue #${issue.number}`
          const issueNumber = issue.number
          const url = issue.html_url || `${repoUrl}/issues/${issueNumber}`

          activities.push({
            type: "issue",
            title: `#${issueNumber} ${title}`,
            repository: repoName,
            url,
            date: createdAt,
          })
          break
        }

        case "IssueCommentEvent": {
          const payload = event.payload as any
          const comment = payload.comment
          const issue = payload.issue

          if (!comment || !issue) break

          const issueNumber = issue.number
          const isPR = issue.pull_request !== undefined
          const url = comment.html_url || issue.html_url || `${repoUrl}/${isPR ? "pull" : "issues"}/${issueNumber}`

          activities.push({
            type: "comment",
            title: isPR ? `Commented on PR #${issueNumber}` : `Commented on issue #${issueNumber}`,
            repository: repoName,
            url,
            date: createdAt,
          })
          break
        }

        case "CreateEvent": {
          const payload = event.payload as any
          const refType = payload.ref_type

          if (refType === "branch") {
            const ref = payload.ref
            activities.push({
              type: "branch",
              title: ref || "Created new branch",
              repository: repoName,
              url: `${repoUrl}/tree/${ref || ""}`,
              date: createdAt,
            })
          }
          // Ignorar outros tipos (tag, repository)
          break
        }

        case "PullRequestReviewEvent": {
          const payload = event.payload as any
          const review = payload.review
          const pr = payload.pull_request

          if (!review || !pr) break

          const prNumber = pr.number
          const _reviewState = review.state
          const url = review.html_url || pr.html_url || `${repoUrl}/pull/${prNumber}`

          activities.push({
            type: "comment",
            title: `Reviewed PR #${prNumber}`,
            repository: repoName,
            url,
            date: createdAt,
          })
          break
        }
      }
    } catch (error) {
      // Ignorar eventos que falharam ao processar
      console.warn(`Error processing event:`, error)
    }
  }

  // Ordenar por data (mais recente primeiro) e limitar
  activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  data.recentActivity = activities.slice(0, max)
}

/**
 * Processa dados de code habits (usa REST API)
 */
// Repositories whose language code habits looks up, the busiest first: one GraphQL call.
const MAX_LANGUAGE_REPOS = 50

/**
 * Primary language of each repository, in one GraphQL call. Code habits credits a commit
 * to its repository's language: push events say nothing about files, and reading the
 * files would cost a call per commit. A repository the token cannot see (deleted, made
 * private) fails its own alias; the others still arrive, in the error's data.
 */
async function fetchPrimaryLanguages(
  rest: Octokit,
  repos: Array<{ owner: string; repo: string }>
): Promise<Map<string, { name: string; color: string }>> {
  const languages = new Map<string, { name: string; color: string }>()
  if (repos.length === 0) return languages

  const variables: Record<string, string> = {}
  const declarations: string[] = []
  const fields: string[] = []
  repos.forEach(({ owner, repo }, i) => {
    variables[`o${i}`] = owner
    variables[`n${i}`] = repo
    declarations.push(`$o${i}: String!, $n${i}: String!`)
    fields.push(`r${i}: repository(owner: $o${i}, name: $n${i}) { primaryLanguage { name color } }`)
  })

  type Result = Record<string, { primaryLanguage: { name: string; color: string | null } | null } | null>
  let data: Result | undefined
  try {
    data = await rest.graphql<Result>(`query(${declarations.join(", ")}) { ${fields.join(" ")} }`, variables)
  } catch (error) {
    data = error instanceof GraphqlResponseError ? (error.data as Result) : undefined
  }

  repos.forEach(({ owner, repo }, i) => {
    const language = data?.[`r${i}`]?.primaryLanguage
    if (language?.name) {
      languages.set(`${owner}/${repo}`, {
        name: language.name,
        color: language.color ?? randomColorWithString(language.name),
      })
    }
  })
  return languages
}

async function processCodeHabitsData(
  rest: Octokit,
  login: string,
  days = 90,
  timeZone?: string
): Promise<{
  data: GithubData["codeHabits"]
  warning?: { type: "rate_limit" | "api_error" | "partial_data"; message: string }
}> {
  const commitsByDay: Record<string, number> = {}
  const commitsByHour: Record<number, number> = {}
  const commitsByDayHour: Record<string, number[]> = {}
  const clock = codeHabitsClock(timeZone)
  const timeZoneLabel = clock.offsetLabel(new Date())
  let totalCommits = 0
  const languages: Record<string, { count: number; color: string }> = {}
  const _fileTypes: Record<string, number> = {}

  try {
    const startTime = Date.now()
    // Fetch public events - using manual pagination for better control over date filtering
    // According to GitHub Events API documentation, public events API returns events for public repos
    // The payload may or may not include commits array, so we use compareCommits API when needed
    // Note: Events API returns up to 300 events total, and events are returned in reverse chronological order
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    const events: any[] = []
    const maxPages = 3 // Events API returns max 300 events (3 pages of 100)

    for (let page = 1; page <= maxPages; page++) {
      try {
        const response = await rest.activity.listPublicEventsForUser({
          username: login,
          per_page: 100,
          page,
        })

        // Filter events by date as we receive them (events are in reverse chronological order)
        let allEventsRecent = true
        for (const event of response.data) {
          if (!event.created_at) continue

          const eventDate = new Date(event.created_at)
          if (eventDate > cutoffDate) {
            events.push(event)
          } else {
            // Events are in reverse chronological order, so if we hit an old event, we're done
            allEventsRecent = false
            break
          }
        }

        // If we found an old event or got less than 100 events, we've reached the end
        if (!allEventsRecent || response.data.length < 100) {
          break
        }
      } catch (apiError: any) {
        // Log API errors but continue if it's just an empty page
        const isNotFound = apiError.status === 404
        const isAuthError = apiError.status === 401 || apiError.status === 403

        if (isAuthError) {
          throw new Error(`GitHub API authentication failed: ${apiError.message}. Token may be invalid or expired.`)
        }

        if (isNotFound) {
          // User not found or no events - this is OK, just break
          break
        }

        // For other errors, log and continue (might be rate limit or temporary issue)
        console.warn(`[GitHub CodeHabits] Error fetching events page ${page} for ${login}:`, apiError.message)
        if (page === 1) {
          // If first page fails, throw to surface the issue
          throw apiError
        }
        break
      }
    }

    if (events.length === 0) {
      console.warn(`[GitHub CodeHabits] ⚠️ No events returned from API! This may indicate:`)
      console.warn(`  - User has no public activity`)
      console.warn(`  - API returned empty response`)
      console.warn(`  - Rate limit or authentication issue`)
    }

    // Filter only user's PushEvents
    // According to GitHub Events API:
    // - Events have: id, type, actor, repo, payload, public, created_at
    // - PushEvent type indicates a push to a repository
    // - actor.login is the username who performed the action
    let pushEvents = events.filter((event) => {
      // Type must be PushEvent
      if (event.type !== "PushEvent") return false

      // Actor must match the requested user (case-insensitive)
      const actorLogin = (event as any).actor?.login
      if (!actorLogin || actorLogin.toLowerCase() !== login.toLowerCase()) return false

      // Must be within the time window
      const createdAt = (event as any).created_at
      if (!createdAt) return false
      const eventDate = new Date(createdAt)
      const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      if (eventDate <= cutoffDate) return false

      return true
    })

    // Limit to max 100 most recent PushEvents for performance
    // Increased from 50 since processing is now much faster with parallelization
    const MAX_PUSH_EVENTS = 100
    if (pushEvents.length > MAX_PUSH_EVENTS) {
      pushEvents = pushEvents.slice(0, MAX_PUSH_EVENTS)
    }

    // Log push events for debugging
    if (process.env.DEBUG_GITHUB === "1" || pushEvents.length === 0) {
      if (pushEvents.length === 0) {
        console.warn(`[GitHub CodeHabits] ⚠️ No push events found for ${login}. This may indicate:`)
        console.warn(`  - User has no public commits in the last ${days} days`)
        console.warn(`  - User's commits are in private repositories (not visible via public events API)`)
        console.warn(`  - Token may not have 'public_repo' or 'repo' scope`)
      }
    }

    // Collect all commit SHAs from push events (limit to last 500 commits for performance)
    // According to GitHub Events API: PushEvent payload may not include commits array
    // We need to fetch commits using the head/before SHAs via compareCommits API
    const commitShas: Array<{ repo: string; owner: string; sha: string; date: Date }> = []
    const MAX_COMMITS = 500 // Increased from 250 - processing is now optimized with parallelization
    const MAX_TIME_MS = 30000 // 30 seconds max processing time (safety limit)

    const commitsCollectionStartTime = Date.now()

    // Helper function to process a single PushEvent and return commits
    async function processPushEvent(
      event: any
    ): Promise<Array<{ sha: string; owner: string; repo: string; date: Date }>> {
      if (!event.created_at) return []

      // Extract repo info - format is "owner/repo"
      const repo = (event as any).repo?.name
      if (!repo) return []

      const [owner, repoName] = repo.split("/")
      if (!owner || !repoName) return []

      const payload = (event as any).payload
      const eventDate = new Date(event.created_at)

      // Check if payload has commits array (older API format - rarely used now)
      let commits: Array<{ sha: string }> = []
      if (payload?.commits && Array.isArray(payload.commits) && payload.commits.length > 0) {
        // Old API format: commits array is present (uncommon in current API)
        commits = payload.commits
      } else if (payload?.head && payload?.before) {
        // New API format: payload has head and before SHAs but no commits array
        // According to GitHub Events API: PushEvent payload has head (newest) and before (oldest) SHAs
        // We need to fetch commits between before and head using compareCommits API
        // Note: If head === before, it's a force push with same SHA (no new commits)
        if (payload.head === payload.before) {
          // Force push with same SHA - no new commits, use head SHA as fallback (1 commit)
          commits = [{ sha: payload.head }]
        } else {
          // Fetch commits between before and head using compare API
          // According to Octokit docs: compareCommits returns commits that are reachable from head but not from base
          try {
            const compareResponse = await rest.repos.compareCommits({
              owner,
              repo: repoName,
              base: payload.before,
              head: payload.head,
            })

            // Extract commit SHAs from the comparison
            // According to GitHub API: commits array contains all commits between base and head (in reverse chronological order)
            const commitNodes = compareResponse.data.commits || []
            commits = commitNodes.map((commit: any) => ({ sha: commit.sha }))

            if (commits.length === 0) {
              // Compare returned 0 commits - this might happen if commits are not in same branch
              // Use head SHA as fallback (at least 1 commit)
              if (process.env.DEBUG_GITHUB === "1") {
                console.warn(
                  `[GitHub CodeHabits] Compare API returned 0 commits for ${owner}/${repoName} (${payload.before.substring(0, 7)}..${payload.head.substring(0, 7)}) - using head SHA as fallback`
                )
              }
              commits = [{ sha: payload.head }]
            }
          } catch (compareError: any) {
            // Handle errors according to GitHub API documentation
            // 404: base or head was not found (deleted branch, commit not found)
            // 422: No common ancestor between base and head
            // 500: Internal server error
            // Rate limit: Octokit handles this automatically, but we catch it here as fallback
            if (compareError.status === 404) {
              // Branch or commit not found - use head SHA as fallback (at least 1 commit)
              if (process.env.DEBUG_GITHUB === "1") {
                console.warn(
                  `[GitHub CodeHabits] Compare API 404 for ${owner}/${repoName} (${payload.before.substring(0, 7)}..${payload.head.substring(0, 7)}) - branch/commit not found, using head SHA as fallback`
                )
              }
            } else if (compareError.status === 422) {
              // No common ancestor - use head SHA as fallback
              if (process.env.DEBUG_GITHUB === "1") {
                console.warn(
                  `[GitHub CodeHabits] Compare API 422 for ${owner}/${repoName} (${payload.before.substring(0, 7)}..${payload.head.substring(0, 7)}) - no common ancestor, using head SHA as fallback`
                )
              }
            } else {
              // Other errors (rate limit, auth, etc.) - Octokit should handle rate limits automatically
              console.warn(
                `[GitHub CodeHabits] Failed to compare commits for ${owner}/${repoName} (${payload.before.substring(0, 7)}..${payload.head.substring(0, 7)}): ${compareError.message} (status: ${compareError.status})`
              )
            }
            // Use head SHA as fallback (at least 1 commit)
            commits = [{ sha: payload.head }]
          }
        }
      } else if (payload?.head) {
        // Fallback: use head SHA if available (at least 1 commit)
        // This handles cases where before is missing
        commits = [{ sha: payload.head }]
      } else {
        // No commit information available - skip this push event
        if (process.env.DEBUG_GITHUB === "1") {
          console.warn(
            `[GitHub CodeHabits] PushEvent ${(event as any).id} has no commit information (no head/before/commits)`
          )
        }
        return []
      }

      // Return commits with metadata
      return commits
        .filter((commit) => commit?.sha)
        .map((commit) => ({
          sha: commit.sha,
          owner,
          repo: repoName,
          date: eventDate,
        }))
    }

    // Process PushEvents in parallel batches for performance
    const BATCH_SIZE = 18 // Process 18 PushEvents in parallel (safe for rate limits)
    let earlyExit = false

    for (let i = 0; i < pushEvents.length && !earlyExit; i += BATCH_SIZE) {
      // Check time limit
      const elapsedTime = Date.now() - commitsCollectionStartTime
      if (elapsedTime > MAX_TIME_MS) {
        earlyExit = true
        break
      }

      // Check commits limit
      if (commitShas.length >= MAX_COMMITS) {
        earlyExit = true
        break
      }

      const batch = pushEvents.slice(i, i + BATCH_SIZE)

      // Process batch in parallel using Promise.allSettled to handle individual failures
      const batchResults = await Promise.allSettled(batch.map((event) => processPushEvent(event)))

      // Collect commits from successful batch results
      for (const result of batchResults) {
        if (result.status === "fulfilled") {
          const batchCommits = result.value

          for (const commit of batchCommits) {
            if (commitShas.length >= MAX_COMMITS) {
              earlyExit = true
              break
            }

            commitShas.push(commit)

            // Count commits by day and hour of the push, on the card's clock
            const { day, hour } = clock.hourAndDay(commit.date)

            commitsByDay[day] = (commitsByDay[day] || 0) + 1
            commitsByHour[hour] = (commitsByHour[hour] || 0) + 1
            const dayHours = (commitsByDayHour[day] ??= Array<number>(24).fill(0))
            dayHours[hour] = (dayHours[hour] ?? 0) + 1
            totalCommits++
          }

          if (earlyExit) break
        } else {
          // Log rejected promises but continue
          if (process.env.DEBUG_GITHUB === "1") {
            console.warn(`[GitHub CodeHabits] Failed to process PushEvent in batch:`, result.reason)
          }
        }
      }

      // Small delay between batches to avoid rate limits (Octokit handles this, but extra safety)
      if (i + BATCH_SIZE < pushEvents.length && !earlyExit) {
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
    }

    // Calculate commit statistics from actual commit data
    // Optimize: Only analyze detailed stats for the most recent 200 commits (increased from 100)
    // Older commits already have basic counts (day/hour) from push event timestamps
    const MAX_DETAILED_ANALYSIS = 200
    // Check remaining time for detailed analysis
    const elapsedTimeBeforeAnalysis = Date.now() - startTime
    const remainingTimeForAnalysis = MAX_TIME_MS - elapsedTimeBeforeAnalysis

    let commitsToAnalyze = commitShas.slice(0, Math.min(MAX_DETAILED_ANALYSIS, commitShas.length))

    // If we're running low on time, reduce commits to analyze
    if (remainingTimeForAnalysis < 15000 && commitsToAnalyze.length > 100) {
      commitsToAnalyze = commitShas.slice(0, 100)
    }

    let totalFilesChanged = 0
    let totalChanges = 0
    let largestCommit = 0
    let analyzedCommitsCount = 0
    let rateLimitHit = false
    const commitAnalysisStartTime = Date.now()

    // Process commits in batches to avoid rate limits (only detailed analysis commits)
    const batchSize = 20
    for (let i = 0; i < commitsToAnalyze.length; i += batchSize) {
      // Check time limit during analysis
      const _elapsedAnalysisTime = Date.now() - commitAnalysisStartTime
      const totalElapsedTime = Date.now() - startTime
      if (totalElapsedTime > MAX_TIME_MS) {
        break
      }

      // Se rate limit foi atingido, parar e usar o que já foi coletado
      if (rateLimitHit) {
        console.warn(
          `⚠️ [GitHub CodeHabits] Rate limit atingido. Usando ${analyzedCommitsCount} commits já analisados de ${commitsToAnalyze.length} total.`
        )
        break
      }

      const batch = commitsToAnalyze.slice(i, i + batchSize)
      const commitPromises = batch.map(async ({ owner, repo, sha }) => {
        try {
          const commitResponse = await rest.repos.getCommit({
            owner,
            repo,
            ref: sha,
          })

          const commit = commitResponse.data
          const stats = commit.stats
          const files = commit.files || []

          if (stats) {
            const changes = (stats.additions || 0) + (stats.deletions || 0)
            totalChanges += changes
            // stats.total is additions + deletions (lines), so it counted lines as files.
            totalFilesChanged += files.length
            largestCommit = Math.max(largestCommit, changes)
            analyzedCommitsCount++
          }
        } catch (error: any) {
          // Rate limit, or the Worker's subrequest cap: past it every fetch fails the
          // same way, so keep what was read and stop asking.
          const isRateLimit =
            error.status === 429 ||
            error.response?.status === 429 ||
            error.message?.toLowerCase().includes("rate limit") ||
            error.message?.toLowerCase().includes("api rate limit") ||
            error.message?.toLowerCase().includes("too many subrequests")

          if (isRateLimit) {
            rateLimitHit = true
            const resetTime = error.response?.headers?.["x-ratelimit-reset"]
              ? new Date(parseInt(error.response.headers["x-ratelimit-reset"]) * 1000).toISOString()
              : "desconhecido"
            console.warn(
              `⚠️ [GitHub CodeHabits] Rate limit atingido ao buscar commit ${sha} de ${owner}/${repo}. Reset em: ${resetTime}`
            )
            return // Para este commit, mas continua processando os outros do batch
          }

          // Ignore outros erros (private repo, deleted commit, etc.)
          if (process.env.DEBUG_GITHUB === "1") {
            console.warn(`Failed to fetch commit ${sha} from ${owner}/${repo}:`, error.message)
          }
        }
      })

      await Promise.all(commitPromises)

      // Pequeno delay entre batches para evitar rate limits
      if (i + batchSize < commitsToAnalyze.length && !rateLimitHit) {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }

    // Scale statistics to account for commits not analyzed in detail
    // Use average from analyzed commits as proxy for all commits
    const averageChangesPerCommit = analyzedCommitsCount > 0 ? Math.round(totalChanges / analyzedCommitsCount) : 0

    // If we analyzed fewer commits than total, scale the stats estimates
    // This provides a more accurate picture while avoiding excessive API calls
    if (analyzedCommitsCount > 0 && totalCommits > analyzedCommitsCount) {
      const scalingFactor = totalCommits / analyzedCommitsCount
      totalChanges = Math.round(totalChanges * scalingFactor)
      totalFilesChanged = Math.round(totalFilesChanged * scalingFactor)
    }

    // Language activity: each commit counts toward its repository's primary language.
    if (!rateLimitHit) {
      const commitsByRepo = new Map<string, { owner: string; repo: string; count: number }>()
      for (const { owner, repo } of commitShas) {
        const key = `${owner}/${repo}`
        const entry = commitsByRepo.get(key) ?? { owner, repo, count: 0 }
        entry.count++
        commitsByRepo.set(key, entry)
      }
      const repos = [...commitsByRepo.values()].sort((a, b) => b.count - a.count).slice(0, MAX_LANGUAGE_REPOS)
      const repoLanguages = await fetchPrimaryLanguages(rest, repos)
      for (const { owner, repo, count } of repos) {
        const language = repoLanguages.get(`${owner}/${repo}`)
        if (!language) continue
        const current = languages[language.name] ?? { count: 0, color: language.color }
        current.count += count
        languages[language.name] = current
      }
    }

    const totalProcessingTime = Date.now() - startTime
    const timeLimitReached = totalProcessingTime >= MAX_TIME_MS

    const result = {
      commitsByHour,
      commitsByDay,
      commitsByDayHour,
      languages,
      commitStats: analyzedCommitsCount > 0 ? { averageChangesPerCommit, totalFilesChanged, largestCommit } : undefined,
      analyzedCommits: analyzedCommitsCount || totalCommits,
      timeZone: clock.timeZone,
      timeZoneLabel,
    }

    // Add warning if time limit was reached
    if (timeLimitReached) {
      return {
        data: result,
        warning: {
          type: "partial_data" as const,
          message: "Processing time limit reached. Data may be incomplete but represents a good sample.",
        },
      }
    }

    // Add warning if rate limit was hit
    if (rateLimitHit) {
      return {
        data: result,
        warning: {
          type: "rate_limit" as const,
          message: "API rate limit reached. Some data may be incomplete.",
        },
      }
    }

    // Add warning if no commits found
    if (totalCommits === 0 && pushEvents.length === 0) {
      return {
        data: result,
        warning: {
          type: "partial_data" as const,
          message: "No commit activity found in the last 90 days.",
        },
      }
    }

    return { data: result }
  } catch (error: any) {
    // Log detailed error information for debugging
    const errorMessage = error?.message || String(error)
    const errorStatus = error?.status || error?.response?.status
    const isRateLimit = errorStatus === 429 || errorMessage?.toLowerCase().includes("rate limit")
    const isAuthError =
      errorStatus === 401 || errorStatus === 403 || errorMessage?.toLowerCase().includes("bad credentials")

    console.error(`[GitHub CodeHabits] Error processing code habits for ${login}:`, {
      message: errorMessage,
      status: errorStatus,
      isRateLimit,
      isAuthError,
      error: error,
    })

    // If it's an auth error, throw to surface the issue
    if (isAuthError) {
      throw new Error(`GitHub authentication failed: ${errorMessage}. Please check your token permissions.`)
    }

    // Return empty data with warning. No commitStats: the card leaves the block out
    // rather than print zeros it never measured.
    const emptyData = {
      commitsByHour: {},
      commitsByDay: {},
      commitsByDayHour: {},
      languages: {},
      analyzedCommits: 0,
      timeZone: clock.timeZone,
      timeZoneLabel,
    }

    if (isRateLimit) {
      return {
        data: emptyData,
        warning: {
          type: "rate_limit" as const,
          message: "API rate limit reached. Data unavailable.",
        },
      }
    }

    return {
      data: emptyData,
      warning: {
        type: "api_error" as const,
        message: "Unable to fetch commit data. Please try again later.",
      },
    }
  }
}
