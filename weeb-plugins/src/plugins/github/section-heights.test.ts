import { renderToStaticMarkup } from "react-dom/server"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { PluginManager } from "../manager"
import { PLUGINS_METADATA } from "../metadata"
import type { GithubData } from "./types"

/**
 * Height of every GitHub section but the calendar (see calendar-height.test.ts and
 * calendar-single-year-height.test.ts) against what the browsers draw.
 *
 * A card for LucasHenriqueDiniz (default, half, favorite_languages with 8 languages and
 * top_repositories) came out 1096px tall for 842px of content. The languages counted 54px
 * a row for rows of 28, and 5 rows when nothing was set, where the component draws 10.
 * Other sections were short and cut their content: top_repositories and gists counted 5
 * cards where the components draw 10 (680px cut for antfu), sponsors and sponsorships 5
 * rows of 10 (394px) and nothing at all for their empty state (92px). recent_activity
 * reserved 124px a card for cards of 98 (229px of blank), and introduction a fixed 130px,
 * 178 in the terminal (102px of blank for torvalds). The terminal counted the body's 8px
 * bottom padding once per section instead of once per card.
 *
 * `MEASURED` is the height of the section in Chrome 158, Firefox 150 and WebKit 26.4
 * (Playwright 1.60), measured 17/11/2026 the way `pnpm --filter @weeb/svg-generator
 * audit:heights` measures it (renderPlugins, theme CSS, no terminal header), with the mock
 * changed as `VARIANTS` says and the process in UTC. Real cards from the GitHub API for
 * LucasHenriqueDiniz, antfu and torvalds, each section alone and all of them in one card,
 * measured within the same tolerance. activity, repositories and star_lists failed with real
 * data until the same day; measured then for those three and jlevy (32 star lists, up to 20
 * drawn), alone and together, all exact.
 *
 * Tolerance: never shorter than the tallest engine, at most 2px over it. Text that wraps
 * (introduction, recent activity titles, star list descriptions) is counted by
 * `wrappedLineCount`, which leaves kerning out, and the width loses a space for WebKit
 * (height.ts), so rows marked WRAP may be up to a line (20px) over. All of them measured
 * exact.
 *
 * Layout changed with the formulas, where a height depended on the engine or was wrong:
 * TerminalGrid fills every column (a row without a subtitle moved the cells after it up a
 * column: 7 gists and their header drew 7 rows, not 8), the People avatars are flex items
 * (on the text baseline they took the font's descent under them), and three terminal lines
 * got a fixed height (Code Habits labels, 18px in WebKit and 19 elsewhere; its language
 * rows, 21px in Firefox; the empty sponsors line, 18 to 26px).
 *
 * Measured again on 23/12/2026, after the default style was redrawn, in Chrome 159 and the same Firefox and WebKit.
 */

type Style = "default" | "terminal"
type Size = "half" | "full"
type Options = Record<string, unknown>
// [sections, style, size, variant, options, [Chrome, Firefox, WebKit] px]
type Case = [string[], Style, Size, keyof typeof VARIANTS, Options, [number, number, number], typeof WRAP?]

const WRAP = "wrap"

function repeat<T>(list: T[], n: number, rename: (item: T, i: number) => T): T[] {
  return Array.from({ length: n }, (_, i) => rename(list[i % list.length] as T, i))
}

const VARIANTS = {
  mock: (m: GithubData): GithubData => m,
  // More than the 10 the component draws by default: "+2 more"
  "12 repos": (m: GithubData): GithubData => ({
    ...m,
    topRepositories: repeat(m.topRepositories!, 12, (r, i) => ({
      ...r,
      name: `repo-${i}`,
      nameWithOwner: `weebprofile/repo-${i}`,
    })),
  }),
  // The card the report came from had 4
  "4 repos": (m: GithubData): GithubData => ({ ...m, topRepositories: m.topRepositories!.slice(0, 4) }),
  // The first two without a description: the terminal grid's third column
  "7 gists": (m: GithubData): GithubData => ({
    ...m,
    gists: {
      totalCount: 7,
      nodes: repeat(m.gists!.nodes, 7, (g, i) => ({
        ...g,
        name: `gist-${i}`,
        description: i < 2 ? null : g.description,
      })),
    },
  }),
  // The followup draws the same boxes for any count: nothing at all, and seven digits
  "no issues": (m: GithubData): GithubData => ({
    ...m,
    followup: {
      scope: "created",
      issues: { open: 0, closed: 0 },
      pullRequests: { open: 0, draft: 0, merged: 0, closed: 0 },
    },
  }),
  "millions of issues": (m: GithubData): GithubData => ({
    ...m,
    followup: {
      scope: "repositories",
      issues: { open: 123456, closed: 9876543 },
      pullRequests: { open: 45678, draft: 1, merged: 1234567, closed: 99999 },
    },
  }),
  "no sponsors": (m: GithubData): GithubData => ({
    ...m,
    sponsors: { totalCount: 0, nodes: [] },
    sponsorships: { totalCount: 0, nodes: [] },
  }),
  "12 sponsors": (m: GithubData): GithubData => ({
    ...m,
    sponsors: { totalCount: 12, nodes: repeat(m.sponsors!.nodes, 12, (s, i) => ({ ...s, login: `sponsor-${i}` })) },
    sponsorships: {
      totalCount: 12,
      nodes: repeat(m.sponsorships!.nodes, 12, (s, i) => ({
        ...s,
        sponsorable: { ...s.sponsorable, login: `s-${i}` },
      })),
    },
  }),
  // No bio, and no activity section to count organizations
  "short intro": (m: GithubData): GithubData => ({
    ...m,
    introduction: { location: "Portland, OR", company: "Linux Foundation" },
    activity: undefined as never,
  }),
  warning: (m: GithubData): GithubData => ({ ...m, warnings: [{ type: "partial_data", message: "x" }] }),
  // A full row of a half card, then "+32 more" on a row of its own
  "8 of 40 people": (m: GithubData): GithubData => ({
    ...m,
    people: { ...m.people!, totalCount: 40, nodes: m.people!.nodes.slice(0, 8) },
  }),
  // Titles that wrap to the two-line clamp, and a footer that wraps: a repository long
  // enough to be truncated, after a file count and its additions and deletions
  "long activity": (m: GithubData): GithubData => ({
    ...m,
    recentActivity: m.recentActivity!.map((a, i) =>
      i === 0
        ? {
            ...a,
            title:
              "#1234 Refactor the whole rendering pipeline so that every section declares its height and the card never gets cut",
          }
        : i === 1
          ? {
              ...a,
              title: "#77 Fix wrapping of long pull request titles in the recent activity section of the GitHub plugin",
              repository: "some-organization-with-a-long-name/an-equally-long-repository-name",
              filesChanged: { files: 123, additions: 45678, deletions: 9012 },
            }
          : i === 2
            ? { ...a, title: "a-really-long-branch-name/that-keeps-going-and-going-until-it-has-to-wrap-somewhere" }
            : a
    ),
  }),
  // A note for repositories GitHub was still computing (202) and one for those of 10,000+
  // commits, under the whole section
  "lines notes": (m: GithubData): GithubData => ({ ...m, lines: { ...m.lines!, pending: 3, tooLarge: 1 } }),
  // Every repository answered 202: the title and the note alone
  "lines only pending": (m: GithubData): GithubData => ({
    ...m,
    lines: {
      ...m.lines!,
      added: 0,
      deleted: 0,
      repositories: [],
      weeks: m.lines!.weeks.map((w) => ({ ...w, added: 0, deleted: 0 })),
      pending: 5,
    },
  }),
  // Fewer repositories than the 4 listed by default
  "lines 2 repos": (m: GithubData): GithubData => ({
    ...m,
    lines: { ...m.lines!, repositories: m.lines!.repositories.slice(0, 2) },
  }),
  // Names and counts too long for one line: truncated, never wrapped
  "lines long names": (m: GithubData): GithubData => ({
    ...m,
    lines: {
      ...m.lines!,
      repositories: m.lines!.repositories.map((r, i) => ({
        ...r,
        name: `some-organization-with-a-long-name/an-equally-long-repository-name-${i}`,
        added: r.added * 1000,
      })),
    },
  }),
  // A list of 12 with its first 5 drawn: "+7 more repositories"
  "long star list": (m: GithubData): GithubData => ({
    ...m,
    starLists: [
      { ...m.starLists![0]!, totalCount: 12, repositories: m.starLists!.flatMap((list) => list.repositories) },
      m.starLists![1]!,
    ],
  }),
}

const CUSTOM_TEXT = "Hi! I build things for the web.\nCurrently learning Rust and writing small tools."
const SEVEN = ["profile", "activity", "favorite_languages", "gists", "stargazers", "people", "recent_activity"]

const MEASURED: Case[] = [
  [["favorite_languages"], "default", "half", "mock", {}, [330, 330, 330]],
  [["favorite_languages"], "default", "full", "mock", {}, [330, 330, 330]],
  [["favorite_languages"], "terminal", "half", "mock", {}, [292, 292, 292]],
  [["favorite_languages"], "terminal", "full", "mock", {}, [292, 292, 292]],
  [["favorite_languages"], "default", "half", "mock", { favorite_languages_max_languages: 8 }, [274, 274, 274]],
  [["favorite_languages"], "default", "full", "mock", { favorite_languages_max_languages: 8 }, [274, 274, 274]],
  [["favorite_languages"], "terminal", "half", "mock", { favorite_languages_max_languages: 8 }, [244, 244, 244]],
  [["favorite_languages"], "terminal", "full", "mock", { favorite_languages_max_languages: 8 }, [244, 244, 244]],
  [
    ["favorite_languages"],
    "default",
    "half",
    "mock",
    { favorite_languages_max_languages: 3, favorite_languages_ignore_languages: "TypeScript, javascript" },
    [134, 134, 134],
  ],
  [["favorite_languages"], "default", "half", "mock", { favorite_languages_hide_title: true }, [290, 290, 290]],
  // Twenty of the mock's 22: "Objective-C++" wrapped to two lines in half's 133px column
  // (634px drawn for 610) until its name was truncated, measured 18/11/2026.
  [["favorite_languages"], "default", "half", "mock", { favorite_languages_max_languages: 20 }, [610, 610, 610]],
  [["favorite_languages"], "default", "full", "mock", { favorite_languages_max_languages: 20 }, [610, 610, 610]],
  [["favorite_languages"], "terminal", "half", "mock", { favorite_languages_max_languages: 20 }, [532, 532, 532]],
  [["favorite_license"], "default", "half", "mock", {}, [88, 88, 88]],
  [["favorite_license"], "default", "full", "mock", {}, [88, 88, 88]],
  [["favorite_license"], "terminal", "half", "mock", {}, [111, 111, 110]],
  [["favorite_license"], "terminal", "full", "mock", {}, [111, 111, 110]],
  [["code_habits"], "default", "half", "mock", {}, [458, 458, 458]],
  [["code_habits"], "default", "half", "mock", { code_habits_variant: "punchcard" }, [294, 294, 294]],
  [["code_habits"], "terminal", "half", "mock", { code_habits_variant: "punchcard" }, [378, 378, 378]],
  [["code_habits"], "default", "full", "mock", { code_habits_variant: "punchcard" }, [350, 350, 350]],
  [["code_habits"], "terminal", "full", "mock", { code_habits_variant: "punchcard" }, [378, 378, 378]],
  [["code_habits"], "default", "half", "mock", { code_habits_variant: "summary" }, [286, 286, 286]],
  [["code_habits"], "terminal", "half", "mock", { code_habits_variant: "summary" }, [306, 306, 306]],
  [["code_habits"], "default", "full", "mock", { code_habits_variant: "summary" }, [286, 286, 286]],
  [["code_habits"], "terminal", "full", "mock", { code_habits_variant: "summary" }, [306, 306, 306]],
  [["code_habits"], "default", "full", "mock", {}, [458, 458, 458]],
  [["code_habits"], "terminal", "half", "mock", {}, [638, 638, 638]],
  [["code_habits"], "terminal", "full", "mock", {}, [638, 638, 638]],
  [["code_habits"], "default", "half", "mock", { code_habits_hide_hours: true }, [324, 324, 324]],
  [["code_habits"], "default", "half", "mock", { code_habits_hide_weekdays: true }, [386, 386, 386]],
  [
    ["code_habits"],
    "default",
    "full",
    "mock",
    { code_habits_hide_weekdays: true, code_habits_hide_stats: true },
    [322, 322, 322],
  ],
  [
    ["code_habits"],
    "default",
    "half",
    "mock",
    { code_habits_hide_languages: true, code_habits_hide_title: true },
    [418, 418, 418],
  ],
  [
    ["code_habits"],
    "default",
    "half",
    "mock",
    {
      code_habits_hide_hours: true,
      code_habits_hide_weekdays: true,
      code_habits_hide_languages: true,
      code_habits_hide_stats: true,
    },
    [60, 60, 60],
  ],
  [
    ["code_habits"],
    "terminal",
    "half",
    "mock",
    { code_habits_hide_hours: true, code_habits_hide_footer: true },
    [481, 481, 481],
  ],
  [
    ["code_habits"],
    "terminal",
    "half",
    "mock",
    { code_habits_hide_stats: true, code_habits_hide_languages: true },
    [384, 384, 384],
  ],
  [["starred_repositories"], "default", "half", "mock", {}, [582, 582, 582]],
  [["starred_repositories"], "default", "full", "mock", {}, [322, 322, 322]],
  [["starred_repositories"], "terminal", "half", "mock", {}, [280, 280, 280]],
  [["starred_repositories"], "terminal", "full", "mock", {}, [280, 280, 280]],
  [["starred_repositories"], "default", "half", "mock", { starred_repositories_max: 3 }, [218, 218, 218]],
  [["gists"], "default", "half", "mock", {}, [188, 188, 188]],
  [["gists"], "default", "full", "mock", {}, [136, 136, 136]],
  [["gists"], "terminal", "half", "mock", {}, [112, 112, 112]],
  [["gists"], "terminal", "full", "mock", {}, [112, 112, 112]],
  [["gists"], "default", "half", "7 gists", {}, [396, 396, 396]],
  [["gists"], "default", "full", "7 gists", {}, [240, 240, 240]],
  [["gists"], "terminal", "half", "7 gists", {}, [192, 192, 192]],
  [["gists"], "terminal", "full", "7 gists", {}, [192, 192, 192]],
  [["gists"], "default", "half", "7 gists", { gists_max: 2 }, [166, 166, 166]],
  [["gists"], "terminal", "half", "7 gists", { gists_max: 2 }, [120, 120, 120]],
  [["top_repositories"], "default", "half", "mock", {}, [292, 292, 292]],
  [["top_repositories"], "default", "full", "mock", {}, [188, 188, 188]],
  [["top_repositories"], "terminal", "half", "mock", {}, [152, 152, 152]],
  [["top_repositories"], "terminal", "full", "mock", {}, [152, 152, 152]],
  [["top_repositories"], "default", "half", "12 repos", {}, [582, 582, 582]],
  [["top_repositories"], "default", "full", "12 repos", {}, [322, 322, 322]],
  [["top_repositories"], "terminal", "half", "12 repos", {}, [280, 280, 280]],
  [["top_repositories"], "terminal", "full", "12 repos", {}, [280, 280, 280]],
  [
    ["top_repositories"],
    "default",
    "half",
    "12 repos",
    { top_repositories_max: 3, top_repositories_hide_title: true },
    [178, 178, 178],
  ],
  [["stargazers"], "default", "half", "mock", {}, [168, 168, 168]],
  [["stargazers"], "default", "full", "mock", {}, [168, 168, 168]],
  [["stargazers"], "terminal", "half", "mock", {}, [172, 172, 172]],
  [["stargazers"], "terminal", "full", "mock", {}, [172, 172, 172]],
  [["stargazers"], "default", "half", "mock", { stargazers_title: "Stargazers" }, [228, 228, 228]],
  [["stargazers"], "default", "full", "mock", { stargazers_title: "Stargazers" }, [228, 228, 228]],
  [["stargazers"], "default", "half", "mock", { stargazers_hide_title: true }, [188, 188, 188]],
  [["stargazers"], "default", "full", "mock", { stargazers_hide_title: true }, [188, 188, 188]],
  [["star_lists"], "default", "half", "mock", {}, [272, 272, 272], WRAP],
  [["star_lists"], "default", "full", "mock", {}, [162, 162, 162], WRAP],
  [["star_lists"], "terminal", "half", "mock", {}, [92, 92, 92]],
  [["star_lists"], "terminal", "full", "mock", {}, [92, 92, 92]],
  [["star_lists"], "default", "half", "long star list", {}, [320, 320, 320], WRAP],
  [["star_lists"], "default", "full", "long star list", {}, [210, 210, 210], WRAP],
  [["star_lists"], "terminal", "half", "long star list", {}, [92, 92, 92]],
  [["star_lists"], "terminal", "full", "long star list", {}, [92, 92, 92]],
  [["star_lists"], "default", "half", "long star list", { star_lists_max: 1 }, [210, 210, 210], WRAP],
  [["activity"], "default", "half", "mock", {}, [176, 176, 176]],
  [["activity"], "default", "full", "mock", {}, [120, 120, 120]],
  [["activity"], "terminal", "half", "mock", {}, [232, 232, 232]],
  [["activity"], "terminal", "full", "mock", {}, [232, 232, 232]],
  [["activity"], "default", "half", "mock", { activity_hide_title: true }, [136, 136, 136]],
  // Measured 18/11/2026, the same way
  [["followup"], "default", "half", "mock", {}, [170, 170, 170]],
  [["followup"], "default", "full", "mock", {}, [122, 122, 122]],
  [["followup"], "terminal", "half", "mock", {}, [180, 180, 180]],
  [["followup"], "terminal", "full", "mock", {}, [180, 180, 180]],
  [["followup"], "default", "half", "mock", { followup_hide_title: true }, [130, 130, 130]],
  [["followup"], "default", "full", "mock", { followup_hide_title: true }, [82, 82, 82]],
  [["followup"], "terminal", "half", "mock", { followup_hide_title: true }, [180, 180, 180]],
  [["followup"], "default", "half", "mock", { followup_scope: "repositories" }, [170, 170, 170]],
  [["followup"], "default", "half", "mock", { followup_include_archived: false }, [170, 170, 170]],
  [["followup"], "default", "half", "no issues", {}, [170, 170, 170]],
  [["followup"], "default", "full", "no issues", {}, [122, 122, 122]],
  [["followup"], "terminal", "half", "no issues", {}, [180, 180, 180]],
  [["followup"], "default", "half", "millions of issues", {}, [170, 170, 170]],
  [["followup"], "default", "full", "millions of issues", {}, [122, 122, 122]],
  [["followup"], "terminal", "full", "millions of issues", {}, [180, 180, 180]],
  [["activity", "followup", "repositories"], "default", "half", "mock", {}, [494, 494, 494]],
  [["activity", "followup", "repositories"], "default", "full", "mock", {}, [362, 362, 362]],
  [["activity", "followup", "repositories"], "terminal", "half", "mock", {}, [608, 608, 608]],
  [["repositories"], "default", "half", "mock", {}, [148, 148, 148]],
  [["repositories"], "default", "full", "mock", {}, [120, 120, 120]],
  [["repositories"], "terminal", "half", "mock", {}, [212, 212, 212]],
  [["repositories"], "terminal", "full", "mock", {}, [212, 212, 212]],
  [["repositories"], "default", "half", "mock", { repositories_hide_title: true }, [108, 108, 108]],
  [["notable_contributions"], "default", "half", "mock", {}, [440, 440, 440]],
  [["notable_contributions"], "default", "full", "mock", {}, [440, 440, 440]],
  [["notable_contributions"], "terminal", "half", "mock", {}, [252, 252, 252]],
  [["notable_contributions"], "terminal", "full", "mock", {}, [252, 252, 252]],
  [["notable_contributions"], "default", "half", "mock", { notable_contributions_max: 3 }, [160, 160, 160]],
  [["recent_activity"], "default", "half", "mock", {}, [552, 552, 552], WRAP],
  [["recent_activity"], "default", "full", "mock", {}, [292, 292, 292], WRAP],
  [["recent_activity"], "default", "half", "long activity", {}, [552, 552, 552], WRAP],
  [["recent_activity"], "default", "full", "long activity", {}, [292, 292, 292], WRAP],
  [["recent_activity"], "terminal", "half", "mock", {}, [232, 232, 232]],
  [["recent_activity"], "terminal", "full", "mock", {}, [232, 232, 232]],
  [["recent_activity"], "default", "half", "mock", { recent_activity_max: 3 }, [188, 188, 188], WRAP],
  [["recent_activity"], "terminal", "half", "mock", { recent_activity_max: 3 }, [92, 92, 92]],
  [["introduction"], "default", "half", "mock", {}, [128, 128, 128], WRAP],
  [["introduction"], "default", "full", "mock", {}, [92, 92, 92], WRAP],
  [["introduction"], "terminal", "half", "mock", {}, [176, 176, 176], WRAP],
  [["introduction"], "terminal", "full", "mock", {}, [176, 176, 176], WRAP],
  [["introduction"], "default", "half", "short intro", {}, [60, 60, 60], WRAP],
  [["introduction"], "default", "full", "short intro", {}, [60, 60, 60], WRAP],
  [["introduction"], "terminal", "half", "short intro", {}, [76, 76, 76], WRAP],
  [["introduction"], "terminal", "full", "short intro", {}, [76, 76, 76], WRAP],
  [["introduction"], "default", "half", "mock", { introduction_custom_text: CUSTOM_TEXT }, [180, 180, 180], WRAP],
  [["introduction"], "terminal", "half", "mock", { introduction_custom_text: CUSTOM_TEXT }, [268, 268, 268], WRAP],
  [["featured_repositories"], "default", "half", "mock", {}, [416, 416, 416]],
  [["featured_repositories"], "default", "full", "mock", {}, [160, 160, 160]],
  [["featured_repositories"], "terminal", "half", "mock", {}, [112, 112, 112]],
  [["featured_repositories"], "terminal", "full", "mock", {}, [112, 112, 112]],
  [["sponsors"], "default", "half", "mock", {}, [136, 136, 136]],
  [["sponsors"], "default", "full", "mock", {}, [84, 84, 84]],
  [["sponsors"], "terminal", "half", "mock", {}, [112, 112, 112]],
  [["sponsors"], "terminal", "full", "mock", {}, [112, 112, 112]],
  [["sponsors"], "default", "half", "no sponsors", {}, [92, 92, 92]],
  [["sponsors"], "default", "full", "no sponsors", {}, [92, 92, 92]],
  [["sponsors"], "terminal", "half", "no sponsors", {}, [56, 56, 56]],
  [["sponsors"], "terminal", "full", "no sponsors", {}, [56, 56, 56]],
  [["sponsors"], "default", "half", "12 sponsors", {}, [322, 322, 322]],
  [["sponsors"], "default", "full", "12 sponsors", {}, [270, 270, 270]],
  [["sponsors"], "terminal", "half", "12 sponsors", {}, [252, 252, 252]],
  [["sponsors"], "terminal", "full", "12 sponsors", {}, [252, 252, 252]],
  [["sponsorships"], "default", "half", "no sponsors", {}, [92, 92, 92]],
  [["sponsorships"], "default", "full", "no sponsors", {}, [92, 92, 92]],
  [["sponsorships"], "terminal", "half", "no sponsors", {}, [56, 56, 56]],
  [["sponsorships"], "terminal", "full", "no sponsors", {}, [56, 56, 56]],
  [["sponsorships"], "default", "half", "12 sponsors", { sponsorships_max: 5 }, [218, 218, 218]],
  [["people"], "default", "half", "mock", {}, [128, 128, 128]],
  [["people"], "default", "full", "mock", {}, [80, 80, 80]],
  [["people"], "terminal", "half", "mock", {}, [252, 252, 252]],
  [["people"], "terminal", "full", "mock", {}, [252, 252, 252]],
  [["people"], "default", "half", "8 of 40 people", {}, [108, 108, 108]],
  [["people"], "default", "full", "8 of 40 people", {}, [80, 80, 80]],
  [["people"], "terminal", "half", "8 of 40 people", {}, [212, 212, 212]],
  [["people"], "terminal", "full", "8 of 40 people", {}, [212, 212, 212]],
  [["people"], "default", "half", "mock", { people_type: "repository" }, [64, 64, 64]],
  [["people"], "default", "full", "mock", { people_type: "repository" }, [44, 44, 44]],
  [["repository_contributors"], "default", "half", "mock", {}, [292, 292, 292]],
  [["repository_contributors"], "default", "full", "mock", {}, [240, 240, 240]],
  [["repository_contributors"], "terminal", "half", "mock", {}, [252, 252, 252]],
  [["repository_contributors"], "terminal", "full", "mock", {}, [252, 252, 252]],
  [["repository_contributors"], "default", "full", "mock", { repository_contributors_max: 5 }, [136, 136, 136]],
  // lines, measured 18/11/2026 (Chrome 158, Firefox 150, WebKit 26.4)
  [["lines"], "default", "half", "mock", {}, [352, 352, 352]],
  [["lines"], "terminal", "half", "mock", {}, [292, 292, 292]],
  [["lines"], "default", "full", "mock", {}, [352, 352, 352]],
  [["lines"], "terminal", "full", "mock", {}, [292, 292, 292]],
  [["lines"], "default", "half", "mock", { lines_hide_title: true }, [312, 312, 312]],
  [["lines"], "terminal", "half", "mock", { lines_hide_title: true }, [292, 292, 292]],
  [["lines"], "default", "full", "mock", { lines_hide_title: true }, [312, 312, 312]],
  [["lines"], "terminal", "full", "mock", { lines_hide_title: true }, [292, 292, 292]],
  [["lines"], "default", "half", "mock", { lines_hide_history: true }, [232, 232, 232]],
  [["lines"], "terminal", "half", "mock", { lines_hide_history: true }, [200, 200, 200]],
  [["lines"], "default", "full", "mock", { lines_hide_history: true }, [232, 232, 232]],
  [["lines"], "terminal", "full", "mock", { lines_hide_history: true }, [200, 200, 200]],
  [["lines"], "default", "half", "mock", { lines_chart_type: "bars" }, [352, 352, 352]],
  [["lines"], "terminal", "half", "mock", { lines_chart_type: "bars" }, [292, 292, 292]],
  [["lines"], "default", "full", "mock", { lines_chart_type: "bars" }, [352, 352, 352]],
  [["lines"], "terminal", "full", "mock", { lines_chart_type: "bars" }, [292, 292, 292]],
  [["lines"], "default", "half", "mock", { lines_history_period: "6_months" }, [352, 352, 352]],
  [["lines"], "terminal", "half", "mock", { lines_history_period: "6_months" }, [292, 292, 292]],
  [["lines"], "default", "full", "mock", { lines_history_period: "6_months" }, [352, 352, 352]],
  [["lines"], "terminal", "full", "mock", { lines_history_period: "6_months" }, [292, 292, 292]],
  [["lines"], "default", "half", "mock", { lines_history_period: "2_years" }, [352, 352, 352]],
  [["lines"], "terminal", "half", "mock", { lines_history_period: "2_years" }, [292, 292, 292]],
  [["lines"], "default", "full", "mock", { lines_history_period: "2_years" }, [352, 352, 352]],
  [["lines"], "terminal", "full", "mock", { lines_history_period: "2_years" }, [292, 292, 292]],
  [["lines"], "default", "half", "mock", { lines_repositories_shown: 0 }, [208, 208, 208]],
  [["lines"], "terminal", "half", "mock", { lines_repositories_shown: 0 }, [184, 184, 184]],
  [["lines"], "default", "full", "mock", { lines_repositories_shown: 0 }, [208, 208, 208]],
  [["lines"], "terminal", "full", "mock", { lines_repositories_shown: 0 }, [184, 184, 184]],
  [["lines"], "default", "half", "mock", { lines_repositories_shown: 10 }, [424, 424, 424]],
  [["lines"], "terminal", "half", "mock", { lines_repositories_shown: 10 }, [332, 332, 332]],
  [["lines"], "default", "full", "mock", { lines_repositories_shown: 10 }, [424, 424, 424]],
  [["lines"], "terminal", "full", "mock", { lines_repositories_shown: 10 }, [332, 332, 332]],
  [["lines"], "default", "half", "lines notes", {}, [400, 400, 400]],
  [["lines"], "terminal", "half", "lines notes", {}, [332, 332, 332]],
  [["lines"], "default", "full", "lines notes", {}, [400, 400, 400]],
  [["lines"], "terminal", "full", "lines notes", {}, [332, 332, 332]],
  [["lines"], "default", "half", "lines only pending", {}, [56, 56, 56]],
  [["lines"], "terminal", "half", "lines only pending", {}, [52, 52, 52]],
  [["lines"], "default", "full", "lines only pending", {}, [56, 56, 56]],
  [["lines"], "terminal", "full", "lines only pending", {}, [52, 52, 52]],
  [["lines"], "default", "half", "lines 2 repos", {}, [280, 280, 280]],
  [["lines"], "terminal", "half", "lines 2 repos", {}, [252, 252, 252]],
  [["lines"], "default", "full", "lines 2 repos", {}, [280, 280, 280]],
  [["lines"], "terminal", "full", "lines 2 repos", {}, [252, 252, 252]],
  [["lines"], "default", "half", "lines long names", {}, [352, 352, 352]],
  [["lines"], "terminal", "half", "lines long names", {}, [292, 292, 292]],
  [["lines"], "default", "full", "lines long names", {}, [352, 352, 352]],
  [["lines"], "terminal", "full", "lines long names", {}, [292, 292, 292]],
  [["favorite_languages"], "default", "half", "warning", {}, [370, 370, 370]],
  [["favorite_languages"], "default", "full", "warning", {}, [370, 370, 370]],
  [["favorite_languages"], "terminal", "half", "warning", {}, [344, 344, 344]],
  [["favorite_languages"], "terminal", "full", "warning", {}, [344, 344, 344]],
  // The reported card, and seven sections in one: the terminal body's padding is drawn once
  [
    ["favorite_languages", "top_repositories"],
    "default",
    "half",
    "4 repos",
    { favorite_languages_max_languages: 8 },
    [514, 514, 514],
  ],
  [
    ["favorite_languages", "top_repositories"],
    "default",
    "full",
    "4 repos",
    { favorite_languages_max_languages: 8 },
    [410, 410, 410],
  ],
  [
    ["favorite_languages", "top_repositories"],
    "terminal",
    "half",
    "4 repos",
    { favorite_languages_max_languages: 8 },
    [368, 368, 368],
  ],
  [
    ["favorite_languages", "top_repositories"],
    "terminal",
    "full",
    "4 repos",
    { favorite_languages_max_languages: 8 },
    [368, 368, 368],
  ],
  [SEVEN, "default", "half", "7 gists", {}, [1869, 1869, 1869], WRAP],
  [SEVEN, "default", "full", "7 gists", {}, [1357, 1357, 1357], WRAP],
  [SEVEN, "terminal", "half", "7 gists", {}, [1456, 1456, 1456]],
  [SEVEN, "terminal", "full", "7 gists", {}, [1456, 1456, 1456]],
  [["activity", "repositories", "star_lists"], "terminal", "half", "long star list", {}, [520, 520, 520]],
  [["activity", "repositories", "star_lists"], "default", "full", "long star list", {}, [450, 450, 450], WRAP],
  // The isometric calendar: the 40px title and a drawing of a fixed height per size and
  // duration; the statistics sit over the drawing's empty corner. Measured 18/11/2026.
  [["isocalendar"], "default", "half", "mock", {}, [274, 274, 274]],
  [["isocalendar"], "terminal", "half", "mock", {}, [266, 266, 266]],
  [["isocalendar"], "default", "full", "mock", {}, [274, 274, 274]],
  [["isocalendar"], "terminal", "full", "mock", {}, [266, 266, 266]],
  [["isocalendar"], "default", "half", "mock", { isocalendar_hide_title: true }, [234, 234, 234]],
  [["isocalendar"], "terminal", "half", "mock", { isocalendar_hide_title: true }, [266, 266, 266]],
  [["isocalendar"], "default", "full", "mock", { isocalendar_hide_title: true }, [234, 234, 234]],
  [["isocalendar"], "terminal", "full", "mock", { isocalendar_hide_title: true }, [266, 266, 266]],
  [["isocalendar"], "default", "half", "mock", { isocalendar_duration: "full_year" }, [297, 297, 297]],
  [["isocalendar"], "terminal", "half", "mock", { isocalendar_duration: "full_year" }, [289, 289, 289]],
  [["isocalendar"], "default", "full", "mock", { isocalendar_duration: "full_year" }, [337, 337, 337]],
  [["isocalendar"], "terminal", "full", "mock", { isocalendar_duration: "full_year" }, [329, 329, 329]],
  [["isocalendar"], "default", "half", "mock", { isocalendar_hide_stats: true }, [274, 274, 274]],
  [["isocalendar"], "terminal", "half", "mock", { isocalendar_hide_stats: true }, [266, 266, 266]],
  [["isocalendar"], "default", "full", "mock", { isocalendar_hide_stats: true }, [274, 274, 274]],
  [["isocalendar"], "terminal", "full", "mock", { isocalendar_hide_stats: true }, [266, 266, 266]],
]

const plugin = PluginManager.getInstance().get("github")!
const ALL_SECTIONS = (PLUGINS_METADATA.github as { sections: Array<{ id: string }> }).sections.map((s) => s.id)
let mock: GithubData
const realTz = process.env.TZ

beforeAll(async () => {
  // recent_activity groups by the day in the process's time zone; the heights were measured in UTC.
  process.env.TZ = "UTC"
  mock = (await plugin.fetchData({ ...plugin.config, sections: ALL_SECTIONS }, true, undefined, true)) as never
})

afterAll(() => {
  process.env.TZ = realTz
})

describe("github section heights", () => {
  it("uses the mock the heights were measured with", () => {
    expect(mock.languages).toHaveLength(22)
    expect(mock.topRepositories).toHaveLength(5)
    expect(mock.gists?.nodes).toHaveLength(3)
    expect(mock.recentActivity?.length).toBeGreaterThanOrEqual(10)
    expect(mock.people?.nodes).toHaveLength(10)
  })

  it("counts the badge of a pull request closed without merging, as of any other activity", () => {
    const height = (type: "pr" | "closed") => {
      const config = { ...plugin.config, sections: ["recent_activity"], style: "default" }
      const recentActivity = mock.recentActivity!.map((activity) => ({ ...activity, type }))
      return plugin.calculateHeight(config as never, { ...mock, recentActivity } as never, "half")
    }
    expect(height("closed")).toBe(height("pr"))
  })

  it("keeps each favorite language name on one line, as its 24px row counts", () => {
    const config = { ...plugin.config, enabled: true, sections: ["favorite_languages"], style: "default", size: "half" }
    const html = renderToStaticMarkup(
      plugin.render({ ...config, favorite_languages_max_languages: 20 } as never, mock as never) as never
    )
    expect(html).toContain('<span class="truncate">Objective-C++</span>')
  })

  it("covers what Chrome, Firefox and WebKit draw, at most 2px over (20px where text wraps)", () => {
    const wrong: string[] = []
    for (const [sections, style, size, variant, options, measured, wrap] of MEASURED) {
      const config = { ...plugin.config, enabled: true, sections, style, size, ...options }
      const height = plugin.calculateHeight(config as never, VARIANTS[variant](mock) as never, size)
      const tallest = Math.max(...measured)
      if (height < tallest || height - tallest > (wrap ? 20 : 2)) {
        wrong.push(
          `${sections.join("+")} ${style}/${size} ${variant} ${JSON.stringify(options)}: calc=${height} drawn=${measured}`
        )
      }
    }
    expect(wrong).toEqual([])
  })
})
