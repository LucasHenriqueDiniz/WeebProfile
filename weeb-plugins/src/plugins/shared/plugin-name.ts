/**
 * The shape of a plugin's `name`: lowercase snake_case, starting with a letter.
 *
 * The name is the key of the plugin everywhere it is stored: the `plugin` column of
 * `plugin_secrets` in D1, the keys of every saved `plugins_config`, the folder under
 * `messages/plugins/`. Renaming a plugin later is a data migration, so the shape is
 * fixed here, before the first card is saved. snake_case because every multi-word
 * plugin already uses it (`github_repo`, `wow_forever`); a hyphen also cannot be
 * turned into a JavaScript identifier, which the scaffolder needs.
 */
export const PLUGIN_NAME_PATTERN = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/

/** Names registered before the rule existed. Not to be added to. */
export const LEGACY_PLUGIN_NAMES: readonly string[] = ["16personalities"]

export function isWellFormedPluginName(name: string): boolean {
  return PLUGIN_NAME_PATTERN.test(name)
}

export interface PluginNameForms {
  /** The id itself, as stored: `github_repo`. */
  name: string
  /** Prefix of exported values: `githubRepo` → `githubRepoPlugin`. */
  camel: string
  /** Prefix of types and components: `GithubRepo` → `GithubRepoConfig`, `RenderGithubRepo`. */
  pascal: string
  /** Placeholder display name: `Github Repo`. */
  title: string
}

export function pluginNameForms(name: string): PluginNameForms {
  if (!isWellFormedPluginName(name)) throw new Error(`Invalid plugin name: "${name}"`)
  const words = name.split("_")
  const capitalized = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  return {
    name,
    camel: words[0] + capitalized.slice(1).join(""),
    pascal: capitalized.join(""),
    title: capitalized.join(" "),
  }
}
