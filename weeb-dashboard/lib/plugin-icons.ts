import {
  FaChessKnight,
  FaGithub,
  FaGlobe,
  FaHeadphones,
  FaIdCard,
  FaLastfmSquare,
  FaSpotify,
  FaSteam,
} from "react-icons/fa"
import { TbNumber16Small } from "react-icons/tb"
import {
  SiAnilist,
  SiCodeforces,
  SiCodewars,
  SiDevdotto,
  SiDuolingo,
  SiLeetcode,
  SiMyanimelist,
  SiStackoverflow,
  SiWakatime,
} from "react-icons/si"
import { GiCrossedSwords, GiSwordsEmblem, GiWeightLiftingUp } from "react-icons/gi"
import { GoRepo } from "react-icons/go"
import type { ComponentType } from "react"

/**
 * Icon mapping for plugins using react-icons
 * Maps plugin ID to the appropriate icon component
 *
 * IMPORTANT: This mapping must match the plugin IDs exactly from metadata.
 * plugin-icons.test.ts fails for a registered plugin with no icon: AniList and Dev.to
 * went without one, an empty square in the wizard and the SVG list.
 */
const PLUGIN_ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
  github: FaGithub,
  lastfm: FaLastfmSquare,
  // react-icons has no ListenBrainz mark (the MusicBrainz one is another project's).
  listenbrainz: FaHeadphones,
  myanimelist: SiMyanimelist,
  anilist: SiAnilist,
  devto: SiDevdotto,
  "16personalities": TbNumber16Small,
  lyfta: GiWeightLiftingUp,
  steam: FaSteam,
  codewars: SiCodewars,
  codeforces: SiCodeforces,
  leetcode: SiLeetcode,
  stackoverflow: SiStackoverflow,
  wakatime: SiWakatime,
  duolingo: SiDuolingo,
  spotify: FaSpotify,
  github_repo: GoRepo,
  websites: FaGlobe,
  about: FaIdCard,
  wow_forever: GiCrossedSwords,
  // Not Riot's logo: its legal terms keep it for Riot.
  league_of_legends: GiSwordsEmblem,
  chess: FaChessKnight,
}

/**
 * Returns the appropriate icon component for a plugin
 * @param pluginId - The plugin identifier (must match plugin name in metadata)
 * @returns The icon component or null if not found
 */
export function getPluginIcon(pluginId: string): ComponentType<{ className?: string }> | null {
  return PLUGIN_ICON_MAP[pluginId] || null
}
