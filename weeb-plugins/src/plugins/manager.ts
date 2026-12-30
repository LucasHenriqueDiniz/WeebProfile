import type { PluginConfig, PluginData } from "../types/index"
import { personality16Plugin } from "./16personalities/index"
import { aniListPlugin } from "./anilist/index"
import { githubPlugin } from "./github/index"
import { githubRepoPlugin } from "./github_repo/index"
import { lastFmPlugin } from "./lastfm/index"
import { lyftaPlugin } from "./lyfta/index"
import { myAnimeListPlugin } from "./myanimelist/index"
import type { Plugin } from "./shared/types/plugin"
import { withNormalizedOptions } from "./shared/plugin-options"
import { CUSTOM_SECTION } from "./shared/custom/source"
import { PLUGINS_METADATA } from "./metadata"
import { steamPlugin } from "./steam/index"
import { duolingoPlugin } from "./duolingo/index"
import { codewarsPlugin } from "./codewars/index"
import { devToPlugin } from "./devto/index"
import { codeforcesPlugin } from "./codeforces/index"
import { leetcodePlugin } from "./leetcode/index"
import { chessPlugin } from "./chess/index"
import { stackoverflowPlugin } from "./stackoverflow/index"
import { websitesPlugin } from "./websites/index"
import { aboutPlugin } from "./about/index"
import { wakatimePlugin } from "./wakatime/index"
import { wowForeverPlugin } from "./wow_forever/index"
import { listenbrainzPlugin } from "./listenbrainz/index"

/**
 * The registry of plugins. One instance per isolate, shared by every request the
 * Worker is serving at the same time, so it holds nothing that belongs to a request.
 *
 * It used to: initializeActivePlugins() stored the request's enabled plugins here and
 * getActivePlugins() read them back. The renderer read them again after awaiting the
 * plugins' fetchData, by which time another request could have replaced the list, and
 * a plugin vanished from the card with no error. enabledPlugins() takes the request's
 * config instead.
 */
export class PluginManager {
  private static instance: PluginManager
  private plugins: Map<string, Plugin> = new Map()

  private constructor() {
    // Registrar plugins disponíveis
    this.register(githubPlugin)
    this.register(githubRepoPlugin)
    this.register(lastFmPlugin)
    this.register(myAnimeListPlugin)
    this.register(aniListPlugin)
    this.register(personality16Plugin)
    this.register(lyftaPlugin)
    this.register(steamPlugin)
    this.register(duolingoPlugin)
    this.register(codewarsPlugin)
    this.register(devToPlugin)
    this.register(codeforcesPlugin)
    this.register(leetcodePlugin)
    this.register(chessPlugin)
    this.register(stackoverflowPlugin)
    this.register(websitesPlugin)
    this.register(aboutPlugin)
    this.register(wakatimePlugin)
    this.register(wowForeverPlugin)
    this.register(listenbrainzPlugin)
  }

  public static getInstance(): PluginManager {
    if (!PluginManager.instance) {
      PluginManager.instance = new PluginManager()
    }
    return PluginManager.instance
  }

  public register<T extends PluginConfig = PluginConfig, D extends PluginData = PluginData>(
    plugin: Plugin<T, D>
  ): void {
    // AGENTS.md has long said a plugin without an entry in PLUGINS_METADATA fails at
    // start-up. The check lived in a PluginRegistry nobody called, so it never ran;
    // it runs here now, where every plugin is registered.
    if (!(plugin.name in PLUGINS_METADATA)) {
      throw new Error(
        `Plugin "${plugin.name}" has no entry in PLUGINS_METADATA. ` +
          "Run `pnpm --filter @weeb/weeb-plugins run generate-metadata`."
      )
    }

    // Every caller -- the generator, the dashboard's preview, the debug tool -- reaches
    // a plugin through here, so this is where its options get one shape (see
    // shared/plugin-options.ts). The cast is for the plugins' differing config types.
    this.plugins.set(plugin.name, withNormalizedOptions(plugin as unknown as Plugin))
  }

  public get(name: string): Plugin | undefined {
    return this.plugins.get(name)
  }

  public getAll(): Plugin[] {
    return Array.from(this.plugins.values())
  }

  /**
   * The registered plugins this config enables, in the config's order.
   */
  public enabledPlugins(pluginsConfig: Record<string, { enabled?: boolean }>): Array<[string, Plugin]> {
    const enabled: Array<[string, Plugin]> = []
    for (const [name, config] of Object.entries(pluginsConfig)) {
      const plugin = this.plugins.get(name)
      if (config?.enabled && plugin) enabled.push([name, plugin])
    }
    return enabled
  }

  /**
   * Computes total SVG height by summing calculateHeight() across all enabled plugins.
   * Replaces Playwright-based height measurement for Cloudflare Worker compatibility.
   * Adds a 24px safety buffer to absorb minor font-rendering and layout edge cases, unless
   * every plugin that draws something draws only its custom section: a drawing's height is
   * exact, and the file has the drawing's size.
   */
  public calculateTotalHeight(
    pluginsConfig: Record<string, Plugin["config"]>,
    pluginsData: Record<string, PluginData>,
    size: "half" | "full" = "half"
  ): number {
    let total = 0
    let onlyDrawings = true
    for (const [name, config] of Object.entries(pluginsConfig)) {
      if (!config.enabled) continue
      const plugin = this.get(name)
      if (!plugin) continue
      const data = pluginsData[name]
      if (!data) continue
      const sectionHeight = plugin.calculateHeight(config, data, size)
      // Defend against a plugin's calculateHeight() returning NaN/negative (e.g. from a
      // malformed count) -- that must never propagate into the SVG's overall height.
      if (!Number.isFinite(sectionHeight) || sectionHeight <= 0) continue
      total += sectionHeight
      const sections = (config as { sections?: string[] }).sections ?? []
      onlyDrawings &&= sections.length > 0 && sections.every((section) => section === CUSTOM_SECTION)
    }
    return total > 0 && !onlyDrawings ? total + 24 : total
  }
}
