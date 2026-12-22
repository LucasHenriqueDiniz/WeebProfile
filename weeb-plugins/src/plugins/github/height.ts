/**
 * Heights of the GitHub sections, in px, as the browser lays them out (see
 * `calculateHeight` in index.tsx, which sums them).
 *
 * Measured 17/11/2026 in Chrome, Firefox and WebKit (Playwright 1.60) the way
 * `pnpm --filter @weeb/svg-generator audit:heights` measures, with the mock and with real
 * data from the GitHub API; `section-heights.test.ts` pins the measurements. Every number
 * below is a box from the components, named where it is used. Text that wraps goes through
 * `wrappedLineCount`: Poppins, which the default style embeds, and 0.6em a character for
 * the terminal's monospace.
 *
 * Terminal heights are the section drawn alone, so they include the 8px `padding-bottom` of
 * `.terminal-body`, which wraps all the sections of the card once. `calculateHeight` takes
 * it back off every section after the first.
 */

import { type TextFont, textWidth, wrappedLineCount } from "../../utils/text-lines"
import type { GithubConfig, GithubData } from "./types"
import { groupActivitiesByDay } from "./components/RecentActivity"
import { shownRepositories } from "./components/StarLists"
import { DEFAULT_CHART_HEIGHT, TERMINAL_CHART_HEIGHT, linesView } from "./components/Lines"
import { codeHabitsVariant } from "./components/code-habits-insights"
import {
  HOUR_AXIS_HEIGHT,
  PUNCHCARD_GEOMETRY,
  SUMMARY_STRIP_HEIGHT,
  SUMMARY_TILE_HEIGHT,
} from "./components/CodeHabitsVariants"

type Size = "half" | "full"

/** DefaultTitle: 28px row plus `my-1.5`. */
export const DEFAULT_TITLE_HEIGHT = 40
/** TerminalCommand: a 20px line plus `py-0.5`. */
const TERMINAL_COMMAND_HEIGHT = 24
/** `.terminal-body` `padding-bottom`, drawn once per card. */
export const TERMINAL_BODY_PADDING = 8
/** One `text-sm` line (TerminalGrid row and header, terminal lines). */
const LINE = 20
/** "+N more" under a terminal list: `mt-2` and a `text-sm` line. */
const TERMINAL_MORE = 8 + LINE
/** "+N more" under a default list of cards: `mt-3` and a `text-sm` line. */
const DEFAULT_MORE = 12 + LINE

/** Width a section's content gets: the card minus the section's 8px side padding. */
const CONTENT_WIDTH: Record<Size, number> = { half: 415 - 16, full: 830 - 16 }

const title = (hidden: boolean | undefined): number => (hidden ? 0 : DEFAULT_TITLE_HEIGHT)

/** Height of boxes stacked with `gap` between them. */
const stack = (heights: number[], gap: number): number =>
  heights.length === 0 ? 0 : heights.reduce((sum, h) => sum + h, 0) + gap * (heights.length - 1)

/** TerminalCommand, then a TerminalGrid: its header row and one row per item. */
const terminalGrid = (rows: number, more = false): number =>
  TERMINAL_COMMAND_HEIGHT + LINE + rows * LINE + (more ? TERMINAL_MORE : 0) + TERMINAL_BODY_PADDING

/**
 * Lines a text takes, by `wrappedLineCount`, one paragraph per line break (the custom
 * introduction keeps them, `whitespace-pre-line`); an empty paragraph is still a line.
 *
 * The width loses one space: WebKit moves a word down when the space after it does not
 * fit. 47 monospace characters filled a 399px line in Chrome and Firefox and wrapped in
 * WebKit.
 */
function textLines(text: string, maxWidth: number, fontSize: number, font: TextFont, maxLines?: number): number {
  const width = maxWidth - textWidth(" ", fontSize, font)
  const lines = text
    .split("\n")
    .reduce((sum, paragraph) => sum + Math.max(1, wrappedLineCount(paragraph, { fontSize, maxWidth: width, font })), 0)
  return maxLines === undefined ? lines : Math.min(lines, maxLines)
}

/** Rows a `flex-wrap` line of items of these widths takes, `gap` apart. */
function wrappedRows(widths: number[], available: number, gap: number): number {
  let rows = 0
  let used = 0
  for (const width of widths) {
    if (rows === 0 || used + gap + width > available) {
      rows++
      used = width
    } else {
      used += gap + width
    }
  }
  return rows
}

/** Repository cards (starred, gists, top repositories): 120px each, 16px apart. */
function repositoryCards(n: number, hideTitle: boolean | undefined, more: boolean): number {
  return title(hideTitle) + stack(Array(n).fill(120), 16) + (more ? DEFAULT_MORE : 0)
}

/** The name in the profile's header: `text-lg font-semibold` beside the 45px avatar and its `gap-1.5`. */
const PROFILE_NAME_LINE = 28
const PROFILE_NAME_OFFSET = 45 + 6

/**
 * Lines the profile's name is drawn on: one when it fits, two when it does not, the second
 * cut with an ellipsis. Profile.tsx clamps the name to this same count, so nothing is cut
 * off when the width is a little off here (kerning, another font): at worst the second line
 * is left blank.
 */
export function profileNameLines(name: string, size: Size): 1 | 2 {
  return textWidth(name, 18, "poppins", 600) > CONTENT_WIDTH[size] - PROFILE_NAME_OFFSET ? 2 : 1
}

export function profileHeight(gh: GithubData, size: Size, isTerminal: boolean): number {
  if (isTerminal) return 132
  return (size === "full" ? 127 : 119) + (profileNameLines(gh.user?.name ?? "", size) - 1) * PROFILE_NAME_LINE
}

export function favoriteLanguagesHeight(cfg: GithubConfig, languages: GithubData["languages"], isTerminal: boolean) {
  const ignored = cfg.favorite_languages_ignore_languages
    ? cfg.favorite_languages_ignore_languages.split(",").map((lang) => lang.trim().toLowerCase())
    : []
  const shown = (languages ?? []).filter((lang) => !ignored.includes(lang.name.toLowerCase())).length
  if (shown === 0) return 0
  const n = Math.min(shown, cfg.favorite_languages_max_languages ?? 10)
  // The bar, then one row per language, `gap-1` apart: 20px rows under a 20px text bar in
  // the terminal, 24px rows under a 10px bar in the default style.
  if (isTerminal) return TERMINAL_COMMAND_HEIGHT + LINE + n * (4 + LINE) + TERMINAL_BODY_PADDING
  return title(cfg.favorite_languages_hide_title) + 10 + n * (4 + 24)
}

/**
 * The followup section draws the same boxes for every count (numbers do not wrap: they are
 * abbreviated and `whitespace-nowrap`), so its height depends only on the style, the size
 * and the title. Default: the columns of Followup.tsx, the taller being pull requests: its
 * 20px label line, the 10px bar and its legend rows (two states a row in full, one in half),
 * `gap-1` apart. Terminal: per group a label line, the bar line and its legend lines (one
 * for issues, two for pull requests), the groups `gap-2` apart.
 */
export function followupHeight(cfg: GithubConfig, gh: GithubData, size: Size, isTerminal: boolean): number {
  if (!gh.followup) return 0
  if (isTerminal) return TERMINAL_COMMAND_HEIGHT + (3 + 4) * LINE + 8 + TERMINAL_BODY_PADDING
  const legendRows = size === "half" ? 4 : 2
  return title(cfg.followup_hide_title) + LINE + 4 + 10 + 4 + stack(Array(legendRows).fill(LINE), 4)
}

export function favoriteLicenseHeight(cfg: GithubConfig, isTerminal: boolean): number {
  // Terminal: the tree's 19px title (18 in WebKit) and its three 20px lines. Default: the
  // 45px icon beside an `text-lg` and a `text-sm` line.
  if (isTerminal) return TERMINAL_COMMAND_HEIGHT + 19 + 3 * LINE + TERMINAL_BODY_PADDING
  return title(cfg.favorite_license_hide_title) + 48
}

export function codeHabitsHeight(
  cfg: GithubConfig,
  habits: GithubData["codeHabits"] | undefined,
  size: Size,
  isTerminal: boolean
): number {
  if (!habits) return 0
  const hours = !cfg.code_habits_hide_hours
  const weekdays = !cfg.code_habits_hide_weekdays
  const footer = !cfg.code_habits_hide_footer
  const stats = !cfg.code_habits_hide_stats && !!habits.commitStats
  const languages = cfg.code_habits_hide_languages ? 0 : Object.keys(habits.languages ?? {}).length
  const variant = codeHabitsVariant(cfg, habits)

  if (isTerminal) {
    // One `gap-1` column: each block is a label (a 19px line with `my-1`) and its 20px lines.
    const label = 4 + 19 + 4
    const lines: number[] = []
    // Punch card: a line per weekday and the hour axis. Summary: three dotted lines, the
    // hour strip and its axis.
    if (variant === "punchcard") lines.push(label, ...Array(7 + 1).fill(LINE))
    if (variant === "summary") lines.push(label, ...Array(3 + 2).fill(LINE))
    if (variant === "bars" && hours) lines.push(label, ...Array(24).fill(LINE))
    if (variant === "bars" && weekdays) lines.push(label, ...Array(7).fill(LINE))
    // The bar, then the top 5
    if (variant === "bars" && languages > 0) lines.push(label, LINE, ...Array(Math.min(languages, 5)).fill(LINE))
    if (stats) lines.push(label, LINE, LINE, LINE)
    // `text-xs` line with `mt-1`
    if (footer) lines.push(4 + 16)
    return TERMINAL_COMMAND_HEIGHT + stack(lines, 4) + TERMINAL_BODY_PADDING
  }

  // One `gap-2` column: the hour chart (title and 128px bars), the grid of the weekday and
  // language charts (always there, even empty), the statistics and the footer.
  const width = CONTENT_WIDTH[size]
  const weekdayChart = 7 * 28 + 6 * 4 // 7 rows (a `text-xs` line, `mb-1`, an 8px bar), `gap-1`
  const weekdayTitle = (columnWidth: number) =>
    textLines("Commit activity per day of week", columnWidth, 14, "poppins") * LINE
  let grid = 0
  if (weekdays && languages > 0) {
    // Two columns, `gap-x-2`: titles, then charts. The language chart is at most 7 rows,
    // never taller. The weekday title wraps to two lines in a half card's column.
    grid = weekdayTitle((width - 8) / 2) + 8 + weekdayChart
  } else if (weekdays) {
    grid = weekdayTitle(width) + 8 + weekdayChart
  } else if (languages > 0) {
    // Title and chart side by side in the two columns.
    grid = Math.max(LINE, Math.min(languages, 7) * 32 - 4)
  }
  const blocks: number[] = []
  if (variant === "punchcard") {
    // Its label, `gap-2`, seven rows and the hour axis.
    blocks.push(LINE, 7 * PUNCHCARD_GEOMETRY[size].row + HOUR_AXIS_HEIGHT)
  } else if (variant === "summary") {
    // The tiles, the strip's label, the strip and its axis, each `gap-2` apart.
    blocks.push(SUMMARY_TILE_HEIGHT, LINE, SUMMARY_STRIP_HEIGHT + HOUR_AXIS_HEIGHT)
  } else {
    if (hours) blocks.push(LINE + 128)
    blocks.push(grid)
  }
  if (stats) {
    // Title, `gap-2`, then three columns (`gap-2`, `px-4`) of a `text-2xl` number over a
    // `text-xs` label: three lines in a half card, one in a full card.
    const column = (width - 16) / 3 - 32
    const labels = ["Avg. Changes per Commit", "Total Files Changed", "Largest Commit (changes)"]
    const labelLines = Math.max(...labels.map((label) => textLines(label, column, 12, "poppins")))
    blocks.push(LINE + 8 + 32 + labelLines * 16)
  }
  if (footer) blocks.push(16)
  return title(cfg.code_habits_hide_title) + stack(blocks, 8)
}

export function starredRepositoriesHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  const starred = gh.starredRepositories
  if (!starred || starred.totalCount === 0) return 0
  const max = cfg.starred_repositories_max ?? 10
  const n = Math.min(starred.nodes.length, max)
  const more = starred.totalCount > max
  return isTerminal ? terminalGrid(n, more) : repositoryCards(n, cfg.starred_repositories_hide_title, more)
}

export function gistsHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  const gists = gh.gists
  if (!gists || gists.totalCount === 0) return 0
  const max = cfg.gists_max ?? 10
  const n = Math.min(gists.nodes.length, max)
  const more = gists.totalCount > max
  return isTerminal ? terminalGrid(n, more) : repositoryCards(n, cfg.gists_hide_title, more)
}

export function topRepositoriesHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  const repos = gh.topRepositories ?? []
  if (repos.length === 0) return 0
  const max = cfg.top_repositories_max ?? 10
  const n = Math.min(repos.length, max)
  const more = repos.length > max
  return isTerminal ? terminalGrid(n, more) : repositoryCards(n, cfg.top_repositories_hide_title, more)
}

export function stargazersHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  const stargazers = gh.stargazers
  if (!stargazers || stargazers.totalCount === 0) return 0
  // The component lists at most 10 repositories.
  const n = Math.min(stargazers.repositories.length, 10)
  const more = stargazers.repositories.length > 10
  // Terminal: a "Total Stars" row before the repositories.
  if (isTerminal) return terminalGrid(n + 1, more)
  // The 84px total box and its `mb-4`, then 73px rows `gap-4` apart; "+N more" has `mt-4`.
  return title(cfg.stargazers_hide_title) + 84 + 16 + stack(Array(n).fill(73), 16) + (more ? 16 + LINE : 0)
}

export function starListsHeight(cfg: GithubConfig, gh: GithubData, size: Size, isTerminal: boolean): number {
  const lists = (gh.starLists ?? []).slice(0, cfg.star_lists_max ?? 5)
  if (lists.length === 0) return 0
  if (isTerminal) return terminalGrid(lists.length)
  const inner = CONTENT_WIDTH[size] - 24 // the card's `p-3`
  const cards = lists.map((list) => {
    const repos = shownRepositories(list)
    const repoLines: number[] = Array(repos).fill(LINE)
    // "+N more" is a `text-xs` line with `mt-1`
    if (list.totalCount > repos) repoLines.push(4 + 16)
    // The description is clamped to two lines.
    const description = list.description ? textLines(list.description, inner, 14, "poppins", 2) * LINE + 12 : 0
    // `p-3`, the name (24px, `mb-2`), the description (`mb-3`), the repositories `gap-2`
    return 24 + 24 + 8 + description + stack(repoLines, 8)
  })
  return title(cfg.star_lists_hide_title) + stack(cards, 16)
}

export function notableContributionsHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  const n = Math.min(gh.notableContributions?.length ?? 0, cfg.notable_contributions_max ?? 10)
  if (n === 0) return 0
  if (isTerminal) return terminalGrid(n)
  // Rows of a fixed 40px, no gap; the hairline between them is inside the 40px.
  return title(cfg.notable_contributions_hide_title) + n * 40
}

const ACTIVITY_BADGES = new Set(["commit", "pr", "issue", "comment", "branch", "merged", "closed"])

export function recentActivityHeight(cfg: GithubConfig, gh: GithubData, size: Size, isTerminal: boolean): number {
  const activities = (gh.recentActivity ?? []).slice(0, cfg.recent_activity_max ?? 10)
  if (activities.length === 0) return 0
  // One truncated 20px line per activity, no gap
  if (isTerminal) return TERMINAL_COMMAND_HEIGHT + activities.length * LINE + TERMINAL_BODY_PADDING

  // Event content beside the 14px icon and its `gap-3`; the event has no side padding.
  const inner = CONTENT_WIDTH[size] - 14 - 12
  const activityHeight = (activity: (typeof activities)[number]): number => {
    // Badge and time: the badge is 20px, the time alone a 16px `text-xs` line.
    const header = ACTIVITY_BADGES.has(activity.type) ? 20 : 16
    // The title, `text-sm`, clamped to two lines
    const titleLines = textLines(activity.title, inner, 14, "poppins", 2)
    // Files, additions, deletions and repository: `text-xs` items, `gap-x-2`, wrapping into
    // 16px rows with no gap between them. The file count is in the card's font, the rest
    // `font-mono`. The repository is truncated to one line: before, a long name wrapped at
    // its hyphens and the rows had `gap-2` between them, 24px the formula did not count.
    const items: number[] = []
    if (activity.filesChanged) {
      const { files, additions, deletions } = activity.filesChanged
      items.push(textWidth(`${files} file${files !== 1 ? "s" : ""}`, 12))
      if (additions > 0) items.push(textWidth(`+${additions}`, 12, "mono"))
      if (deletions > 0) items.push(textWidth(`-${deletions}`, 12, "mono"))
    }
    items.push(Math.min(textWidth(activity.repository, 12, "mono"), inner))
    const footerRows = wrappedRows(items, inner, 8)
    // `py-2`, then the three rows, the first two with `mb-1`
    return 16 + header + 4 + titleLines * LINE + 4 + footerRows * 16
  }
  // Activities grouped by day: the day's `text-xs` label, then its events with a 1px
  // hairline above all but the first. Every day but the first opens with a hairline and `pt-2`.
  const days = Array.from(groupActivitiesByDay(activities).values()).map(
    (day, i) =>
      (i > 0 ? 1 + 8 : 0) + 16 + (day ?? []).reduce((sum, a, j) => sum + (j > 0 ? 1 : 0) + activityHeight(a), 0)
  )
  return title(cfg.recent_activity_hide_title) + stack(days, 0)
}

export function introductionHeight(cfg: GithubConfig, gh: GithubData, size: Size, isTerminal: boolean): number {
  const intro = gh.introduction
  if (!intro) return 0
  const custom = cfg.introduction_custom_text
  // The bio is a plain paragraph: its line breaks render as spaces.
  const bio = intro.bio?.replace(/\s+/g, " ")
  const organizations = gh.activity?.organizations ?? 0
  const width = CONTENT_WIDTH[size]

  // The details the component lists, as it writes them
  const details: string[] = []
  if (intro.location) details.push(intro.location)
  if (intro.company) details.push(intro.company)
  if (organizations > 0) details.push(`${organizations} organization${organizations !== 1 ? "s" : ""}`)

  if (isTerminal) {
    if (intro.websiteUrl) details.push(intro.websiteUrl)
    if (intro.twitterUsername) details.push(`@${intro.twitterUsername}`)
    // `text-sm` monospace across the body's `px-2`; each detail starts with an emoji.
    const lines = (text: string) => textLines(text, width, 14, "mono") * LINE
    const blocks: number[] = []
    // Paragraphs keep the browser's 1em (14px) margins inside the `gap-1` column.
    if (custom) blocks.push(14 + lines(custom) + 14)
    if (bio) blocks.push(14 + lines(bio) + 14)
    blocks.push(
      stack(
        details.map((detail) => lines(`📍 ${detail}`)),
        4
      )
    )
    return TERMINAL_COMMAND_HEIGHT + stack(blocks, 4) + TERMINAL_BODY_PADDING
  }

  if (intro.websiteUrl) details.push(intro.websiteUrl.replace(/^https?:\/\//, ""))
  if (intro.twitterUsername) details.push(`@${intro.twitterUsername}`)
  const lines = (text: string) => textLines(text, width, 14, "poppins") * LINE
  const blocks: number[] = []
  if (custom) blocks.push(lines(custom))
  if (bio) blocks.push(lines(bio))
  // Details: a 16px icon, `gap-1.5`, the `text-sm` text; `flex-wrap` with `gap-4` both ways
  const rows = wrappedRows(
    details.map((detail) => 16 + 6 + textWidth(detail, 14)),
    width,
    16
  )
  blocks.push(stack(Array(rows).fill(LINE), 16))
  return title(cfg.introduction_hide_title) + stack(blocks, 12)
}

export function featuredRepositoriesHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  // The component draws every repository the fetch kept (at most 20).
  const n = Math.min(gh.featuredRepositories?.length ?? 0, 20)
  if (n === 0) return 0
  if (isTerminal) return terminalGrid(n)
  return title(cfg.featured_repositories_hide_title) + stack(Array(n).fill(120), 16)
}

/** Sponsors and sponsorships draw the same list, and an empty state instead of nothing. */
function sponsorListHeight(
  list: { totalCount: number; nodes: unknown[] } | undefined,
  max: number,
  hideTitle: boolean | undefined,
  isTerminal: boolean
): number {
  const n = Math.min(list?.nodes.length ?? 0, max)
  if (isTerminal) {
    // The empty state is one `h-6` line.
    return n === 0 ? TERMINAL_COMMAND_HEIGHT + 24 + TERMINAL_BODY_PADDING : terminalGrid(n)
  }
  // Empty: a `text-sm` line with `py-4`
  if (n === 0) return title(hideTitle) + 16 + LINE + 16
  // Rows of a 40px avatar in `p-3`, `gap-2`; "+N more" has `mt-2`
  const rows: number[] = Array(n).fill(64)
  if ((list?.totalCount ?? 0) > max) rows.push(8 + LINE)
  return title(hideTitle) + stack(rows, 8)
}

export function sponsorsHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  return sponsorListHeight(gh.sponsors, cfg.sponsors_max ?? 10, cfg.sponsors_hide_title, isTerminal)
}

export function sponsorshipsHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  return sponsorListHeight(gh.sponsorships, cfg.sponsorships_max ?? 10, cfg.sponsorships_hide_title, isTerminal)
}

export function peopleHeight(cfg: GithubConfig, gh: GithubData, size: Size, isTerminal: boolean): number {
  if (cfg.people_type === "repository" && !cfg.people_repository) {
    // The component draws an error box instead, in both styles: `p-3` around a `text-sm`
    // message that wraps to two lines in a half card.
    return 24 + (size === "half" ? 2 : 1) * LINE + (isTerminal ? TERMINAL_BODY_PADDING : 0)
  }
  const people = gh.people
  if (!people || people.nodes.length === 0) return 0
  const max = cfg.people_max ?? 10
  const n = Math.min(people.nodes.length, max)
  if (isTerminal) return terminalGrid(n)

  // 40px avatars, `flex-wrap` with `gap-2` both ways
  const width = CONTENT_WIDTH[size]
  const perRow = Math.floor((width + 8) / 48)
  const rows = Math.ceil(n / perRow)
  let height = stack(Array(rows).fill(40), 8)
  if (people.totalCount > max) {
    // "+N more" (`ml-2`, `text-sm`) follows the last avatar, or starts a 20px row of its own.
    const used = (n - perRow * (rows - 1)) * 48 - 8
    const moreWidth = 8 + 8 + textWidth(`+${people.totalCount - max} more`, 14)
    if (used + moreWidth > width) height += 8 + LINE
  }
  return title(cfg.people_hide_title) + height
}

export function repositoryContributorsHeight(cfg: GithubConfig, gh: GithubData, size: Size, isTerminal: boolean) {
  const n = Math.min(gh.repositoryContributors?.length ?? 0, cfg.repository_contributors_max ?? 10)
  if (n === 0) return 0
  if (isTerminal) return terminalGrid(n)
  // Cards of a 32px avatar beside two lines (20 + 16) in `p-2`, 2 or 3 columns, `gap-3`
  const rows = Math.ceil(n / (size === "full" ? 3 : 2))
  return title(cfg.repository_contributors_hide_title) + stack(Array(rows).fill(52), 12)
}

export function linesHeight(cfg: GithubConfig, gh: GithubData, isTerminal: boolean): number {
  const view = linesView(cfg, gh.lines)
  if (!view) return 0
  const repositories = view.repositories.length
  const notes = view.notes.length
  if (isTerminal) {
    // Three 20px lines, the chart under its `text-xs` label (`mt-2`, `mt-1`), the grid
    // (`mt-2`, header and rows) and the notes (`mt-1`, 16px lines).
    return (
      TERMINAL_COMMAND_HEIGHT +
      (view.hasLines ? 3 * LINE : 0) +
      (view.period ? 8 + 16 + 4 + TERMINAL_CHART_HEIGHT : 0) +
      (repositories > 0 ? 8 + LINE + repositories * LINE : 0) +
      notes * (4 + 16) +
      TERMINAL_BODY_PADDING
    )
  }
  // One `gap-2` column: the 48px totals, the chart over its 12px labels (`mt-1`), rows of a
  // 20px line and a 4px bar (`mt-1`) `gap-2` apart, and the notes' 16px lines.
  const blocks: number[] = []
  if (view.hasLines) blocks.push(48)
  if (view.period) blocks.push(DEFAULT_CHART_HEIGHT + 4 + 12)
  if (repositories > 0) blocks.push(stack(Array(repositories).fill(28), 8))
  blocks.push(...Array(notes).fill(16))
  return title(cfg.lines_hide_title) + stack(blocks, 8)
}
