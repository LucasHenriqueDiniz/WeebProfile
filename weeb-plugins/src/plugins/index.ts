/**
 * Plugin registry
 */

export { personality16Plugin } from "./16personalities/index"
export { githubPlugin } from "./github/index"
export { lastFmPlugin } from "./lastfm/index"
export { lyftaPlugin } from "./lyfta/index"
export { PluginManager } from "./manager"
export { myAnimeListPlugin } from "./myanimelist/index"
export { steamPlugin } from "./steam/index"

// Export centralized metadata
export {
  getAllPluginsMetadata,
  getPluginCategory,
  getPluginMetadata,
  getPluginsByCategory,
  getPluginsGroupedByCategory,
  getSectionConfigOptions,
  isValidCategory,
  isValidPluginMetadata,
  isValidPluginName,
  PLUGINS_METADATA,
  type EssentialConfigKeyMetadata,
  type PluginCategory,
  type PluginMetadata,
  type PluginSection,
  type SectionConfigOption,
} from "./metadata"

// Export config option types
export type { ConfigOptionHelpFields } from "./config-option-types"

// Export plugin tags system
export { getAllTags, getPluginsByTag, getPluginTags, hasPluginTag, PLUGIN_TAGS, type PluginTag } from "./tags"
export { duolingoPlugin } from "./duolingo/index"
export { codewarsPlugin } from "./codewars/index"
export { codeforcesPlugin } from "./codeforces/index"
export { leetcodePlugin } from "./leetcode/index"
export { chessPlugin } from "./chess/index"
export { stackoverflowPlugin } from "./stackoverflow/index"
export { websitesPlugin } from "./websites/index"
export { aboutPlugin } from "./about/index"
export { wakatimePlugin } from "./wakatime/index"
export { listenbrainzPlugin } from "./listenbrainz/index"
export { leagueOfLegendsPlugin } from "./league_of_legends/index"
