export interface ContributionDay {
  color: string
  contributionCount: number
  date: string
  weekday?: number
}

export interface ContributionWeek {
  contributionDays: ContributionDay[]
}

export interface GithubConfig {
  enabled: boolean
  sections: string[]
  username: string
  profile_hide_title?: boolean
  profile_title?: string
  profile_hide_avatar?: boolean
  favorite_languages_title?: string
  favorite_languages_hide_title?: boolean
  favorite_license_title?: string
  favorite_license_hide_title?: boolean
  favorite_languages_max_languages?: number
  favorite_languages_ignore_languages?: string
  repositories_title?: string
  repositories_hide_title?: boolean
  repositories_use_private?: boolean
  activity_title?: string
  activity_hide_title?: boolean
  followup_title?: string
  followup_hide_title?: boolean
  /** Whose issues and pull requests: the ones the user opened, or the ones on the user's repositories. */
  followup_scope?: "created" | "repositories"
  followup_include_archived?: boolean
  calendar_title?: string
  calendar_hide_title?: boolean
  code_habits_title?: string
  code_habits_hide_title?: boolean
  code_habits_hide_languages?: boolean
  code_habits_hide_stats?: boolean
  code_habits_hide_weekdays?: boolean
  code_habits_hide_hours?: boolean
  code_habits_hide_footer?: boolean
  /** IANA time zone for the hours and weekdays, e.g. "America/Sao_Paulo". UTC when unset or invalid. */
  code_habits_timezone?: string
  /** "bars" (hour and weekday charts), "punchcard" (weekday × hour dots) or "summary" (highlights and an hour strip). */
  code_habits_variant?: "bars" | "punchcard" | "summary"
  starred_repositories_title?: string
  starred_repositories_hide_title?: boolean
  starred_repositories_max?: number
  gists_title?: string
  gists_hide_title?: boolean
  gists_max?: number
  stargazers_title?: string
  stargazers_hide_title?: boolean
  top_repositories_title?: string
  top_repositories_hide_title?: boolean
  top_repositories_max?: number
  // Novas seções
  calendar_year_mode?: "last_year" | "current_year" | "full" | "last_6_months"
  calendar_hide_legends?: boolean
  calendar_hide_weeks?: boolean
  calendar_hide_months?: boolean
  calendar_full_max_years?: number
  isocalendar_hide_title?: boolean
  isocalendar_title?: string
  isocalendar_duration?: "half_year" | "full_year"
  isocalendar_hide_stats?: boolean
  star_lists_hide_title?: boolean
  star_lists_title?: string
  star_lists_max?: number
  notable_contributions_hide_title?: boolean
  notable_contributions_title?: string
  notable_contributions_max?: number
  recent_activity_hide_title?: boolean
  recent_activity_title?: string
  recent_activity_max?: number
  introduction_hide_title?: boolean
  introduction_title?: string
  introduction_custom_text?: string
  featured_repositories_hide_title?: boolean
  featured_repositories_title?: string
  featured_repositories_urls?: string
  featured_repositories_max?: number
  sponsorships_hide_title?: boolean
  sponsorships_title?: string
  sponsorships_max?: number
  sponsors_hide_title?: boolean
  sponsors_title?: string
  sponsors_max?: number
  people_hide_title?: boolean
  people_title?: string
  people_type?: "profile" | "repository"
  people_repository?: string
  people_max?: number
  repository_contributors_hide_title?: boolean
  repository_contributors_title?: string
  repository_contributors_repository?: string
  repository_contributors_max?: number
  lines_hide_title?: boolean
  lines_title?: string
  lines_hide_history?: boolean
  lines_chart_type?: "area" | "bars"
  lines_history_period?: "6_months" | "1_year" | "2_years"
  lines_repositories_shown?: number
  lines_repositories_max?: number
}

export interface GithubData {
  // Warnings from API (rate limits, partial data, etc)
  warnings?: Array<{
    type: "rate_limit" | "api_error" | "partial_data" | "auth_error"
    message: string
    section?: string
  }>
  user: {
    login: string
    name: string
    bio?: string
    avatarUrl: string | null
    location?: string
    company?: string
    websiteUrl?: string
    twitterUsername?: string
    createdAt: string
    followers: number
    following: number
    repositories: { totalCount: number }
    contributionCalendar: {
      totalContributions: number
      weeks: ContributionWeek[]
    }
    repositoriesContributedTo: number
    contributionsCollection?: {
      totalCommitContributions: number
      totalIssueContributions: number
      totalPullRequestContributions: number
      totalPullRequestReviewContributions: number
    }
  }
  activity: {
    totalCommitContributions: number
    totalRepositoriesWithContributedCommits: number
    totalPullRequestContributions: number
    totalPullRequestReviewContributions: number
    totalIssueContributions: number
    restrictedContributionsCount: number
    repositoriesContributedTo: number
    issueComments: number
    organizations: number
    following: number
    sponsorshipsAsSponsor: number
    starredRepositories: number
    watching: number
    pullRequests: number
    issues: number
    gists: number
  }
  /** Issues and pull requests by state, all time (GitHub search counts). */
  followup?: {
    scope: "created" | "repositories"
    issues: { open: number; closed: number }
    /** `open` leaves drafts out; `draft` is the open drafts, a closed draft counts as closed. */
    pullRequests: { open: number; draft: number; merged: number; closed: number }
  }
  calendar: {
    totalContributions: number
    weeks: ContributionWeek[]
    years?: Array<{
      year: number
      totalContributions: number
      weeks: ContributionWeek[]
    }>
  }
  /** Contributions per day of the isometric calendar's window (isocalendar.ts). */
  isocalendar?: {
    /** The Sunday the first column starts on. */
    start: string
    /** Today (UTC), the last day drawn. */
    end: string
    /** From the window's first day to `end`, oldest first. */
    days: Array<{ date: string; count: number }>
  }
  languages: Array<{
    name: string
    size: number
    color: string
  }>
  repositories: {
    /** Every repository the section counts; `nodes` may be fewer (see fetchOwnedRepositories). */
    totalCount: number
    /** The counts the section sums, nothing more: asking GitHub for more timed it out. */
    nodes: Array<{
      stargazerCount: number
      forkCount: number
      watchers: {
        totalCount: number
      }
      packages: {
        totalCount: number
      }
    }>
  }
  totalDiskUsage: number
  sponsoringCount: number
  favoriteLicense: {
    name: string
    /** "GPL-3.0": the name does not fit beside the other numbers. */
    spdxId?: string
    count: number
    total: number
  }
  codeHabits: {
    commitsByHour: {
      [key: number]: number
    }
    commitsByDay: {
      [key: string]: number
    }
    /** Commits per weekday name and hour (24 counts), for the punch card. Absent in older data. */
    commitsByDayHour?: Record<string, number[]>
    languages: {
      [key: string]: {
        count: number
        color: string
      }
    }
    /** Absent when no commit could be read in detail: zeros would read as a real measurement. */
    commitStats?: {
      averageChangesPerCommit: number
      totalFilesChanged: number
      largestCommit: number
    }
    analyzedCommits: number
    /** IANA zone the hours and weekdays were counted in. Absent in data from before it existed. */
    timeZone?: string
    /** Its offset when the card was made, e.g. "UTC-3", shown next to the hours. */
    timeZoneLabel?: string
  }
  // Novas seções inspiradas no lowlighter/metrics
  starredRepositories?: {
    totalCount: number
    nodes: Array<{
      name: string
      nameWithOwner: string
      description: string | null
      url: string
      stargazerCount: number
      forkCount: number
      primaryLanguage: {
        name: string
        color: string
      } | null
      updatedAt: string
    }>
  }
  gists?: {
    totalCount: number
    nodes: Array<{
      name: string
      description: string | null
      url: string
      files: Array<{
        name: string
        language: string | null
      }>
      updatedAt: string
      stargazerCount: number
    }>
  }
  topRepositories?: Array<{
    name: string
    nameWithOwner: string
    description: string | null
    url: string
    stargazerCount: number
    forkCount: number
    primaryLanguage: {
      name: string
      color: string
    } | null
    updatedAt: string
  }>
  stargazers?: {
    totalCount: number
    repositories: Array<{
      name: string
      stargazerCount: number
    }>
  }
  // Novas seções
  introduction?: {
    bio?: string
    location?: string
    company?: string
    websiteUrl?: string
    twitterUsername?: string
  }
  recentActivity?: Array<{
    type: "commit" | "pr" | "issue" | "comment" | "branch" | "merged" | "closed"
    title: string
    repository: string
    url: string
    date: string
    filesChanged?: {
      files: number
      additions: number
      deletions: number
    }
  }>
  starLists?: Array<{
    name: string
    description: string | null
    /** Repositories in the list; `repositories` holds the first few. */
    totalCount: number
    repositories: Array<{
      name: string
      nameWithOwner: string
      url: string
      stargazerCount: number
    }>
  }>
  notableContributions?: Array<{
    repository: string
    repositoryUrl: string
    contributions: number
    type: "commits" | "prs" | "issues"
  }>
  featuredRepositories?: Array<{
    name: string
    nameWithOwner: string
    description: string | null
    url: string
    createdAt: string
    stargazerCount: number
    forkCount: number
    issuesCount?: number
    pullRequestsCount?: number
    primaryLanguage: {
      name: string
      color: string
    } | null
    license?: {
      name: string
      spdxId: string
    } | null
  }>
  sponsorships?: {
    totalCount: number
    nodes: Array<{
      sponsorable: {
        login: string
        name: string | null
        avatarUrl: string | null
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
      avatarUrl: string | null
      tier: {
        name: string
        monthlyPriceInDollars: number
      } | null
    }>
  }
  people?: {
    type: "profile" | "repository"
    totalCount: number
    nodes: Array<{
      login: string
      name: string | null
      avatarUrl: string | null
      contributions?: number
    }>
  }
  repositoryContributors?: Array<{
    login: string
    name: string | null
    avatarUrl: string | null
    contributions: number
  }>
  /** Lines added and deleted by the user, from each repository's contributor statistics. */
  lines?: {
    /** All time, in the repositories GitHub answered for. */
    added: number
    deleted: number
    /** The last 104 weeks (Sunday, UTC), oldest first, the empty ones too. */
    weeks: Array<{ date: string; added: number; deleted: number }>
    /** The repositories with lines of the user, the most changed first. */
    repositories: Array<{ name: string; added: number; deleted: number }>
    /** Repositories asked. */
    queried: number
    /** Still 202 after the retries: GitHub was computing them. */
    pending: number
    /** 10,000 commits or more: GitHub counts no line there. */
    tooLarge: number
  }
}
