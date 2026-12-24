import { PLUGINS_METADATA, type PluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { PREVIEW_PLUGINS } from "@/lib/preview/public-preview"
import { isSuspended } from "./suspended"

const METADATA = PLUGINS_METADATA as unknown as Record<string, PluginMetadata>

/** The query of `/dashboard/new/profile` that opens the editor with plugins already on the card. */
export const STARTER_PARAM = "start"

/** Whether a plugin can go on a profile card today. The repository card has its own editor. */
export const canStartWith = (plugin: string): boolean =>
  Object.keys(METADATA).includes(plugin) && plugin !== "github_repo" && !isSuspended(plugin)

/** What a plugin puts on the card before anyone has picked a section. */
export function starterSections(plugin: string): string[] {
  const chosen = (PREVIEW_PLUGINS as Record<string, { sections: readonly string[] }>)[plugin]?.sections
  if (chosen) return [...chosen]
  const first = METADATA[plugin]?.sections[0]?.id
  return first ? [first] : []
}

export const starterPath = (plugins: readonly string[]): string =>
  `/dashboard/new/profile${plugins.length > 0 ? `?${STARTER_PARAM}=${plugins.join(",")}` : ""}`

/** The plugins named in the address, each once, without the ones that cannot be on a card. */
export function parseStarter(params: URLSearchParams): string[] {
  const names = (params.get(STARTER_PARAM) ?? "").split(",").map((name) => name.trim())
  return [...new Set(names)].filter(canStartWith)
}
