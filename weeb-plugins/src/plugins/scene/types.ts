import type { BasePluginConfig } from "../shared/types/base"
import type { WebsiteConfigItem, WebsiteEntry } from "../websites/types"

/** "auto" follows the reader's light or dark theme. */
export type SceneTime = "auto" | "day" | "night"

export interface SceneConfig extends BasePluginConfig {
  /** GitHub username: the sea is its contributions. */
  username?: string
  scene_title?: string
  scene_text?: string
  scene_link?: string
  scene_year_text?: string
  scene_time?: SceneTime
  scene_animate?: boolean
  scene_items?: WebsiteConfigItem[]
  scene_languages_max?: number
  [key: string]: unknown
}

export interface SceneLanguage {
  name: string
  /** Its part of the code in the user's repositories, in percent. */
  share: number
}

export interface SceneData {
  username: string
  /** Contributions per week of the last year, oldest first. Null when the section is off. */
  weeks: number[] | null
  projects: WebsiteEntry[]
  languages: SceneLanguage[]
}
