import { SECTION_PREVIEWS } from "@/lib/config/section-previews"

/**
 * What each sticker of the home's album shows: the plugin's sections that fill its window and
 * can be recognised at that size, one under the other as in a real card when one is short.
 * Of two that work, the lighter file: some with pictures weigh 300 KB.
 */
export const STICKER_SECTIONS: Record<string, string[]> = {
  github: ["isocalendar"],
  github_repo: ["overview"],
  listenbrainz: ["recent_tracks"],
  lastfm: ["top_albums"],
  myanimelist: ["anime_favorites"],
  anilist: ["currently_watching"],
  steam: ["recent_games"],
  wow_forever: ["character"],
  league_of_legends: ["ranked"],
  chess: ["results", "ratings"],
  codeforces: ["rating_rank", "problems_solved"],
  codewars: ["rank_honor", "completed_kata"],
  leetcode: ["skills"],
  stackoverflow: ["badges", "tags_expertise"],
  wakatime: ["languages"],
  devto: ["top_tags", "recent_articles"],
  duolingo: ["current_streak", "languages_learning"],
  lyfta: ["recent_workouts"],
  "16personalities": ["personality"],
  websites: ["websites"],
  about: ["neofetch"],
}

/** The eight a phone shows before a category is picked: something of each. */
export const PHONE_STICKERS = ["github", "wakatime", "lastfm", "myanimelist", "steam", "duolingo", "lyfta", "websites"]

/** Height, in the card's own px, that fills a sticker's window on a desktop. */
export const STICKER_HEIGHT = 265

export interface StickerImage {
  section: string
  width: number
  height: number
}

/** The sections of a plugin's sticker. One not listed above takes its first ones, until they fill it. */
export function stickerImages(plugin: string): StickerImage[] {
  const previews = SECTION_PREVIEWS[plugin] ?? {}
  const images: StickerImage[] = []
  let filled = 0
  for (const section of STICKER_SECTIONS[plugin] ?? Object.keys(previews)) {
    const size = previews[section]?.default
    if (!size) continue
    if (filled >= STICKER_HEIGHT) break
    images.push({ section, width: size[0], height: size[1] })
    filled += (size[1] * 415) / size[0]
  }
  return images
}
