import { useLocale } from "@/i18n/use-translations"
import { pluginMeta, usePluginText } from "./use-plugin-text"

interface NamedCard {
  name: string
  pluginsOrder?: string | null
  pluginsConfig?: unknown
}

/** The plugins on a saved card, in the order they are drawn. */
export function pluginsOf({ pluginsOrder, pluginsConfig }: Omit<NamedCard, "name">): string[] {
  const config = (pluginsConfig ?? {}) as Record<string, { enabled?: boolean } | undefined>
  const on = Object.keys(config).filter((plugin) => config[plugin]?.enabled !== false)
  const order = (pluginsOrder ?? "").split(",").filter((plugin) => on.includes(plugin))
  return [...order, ...on.filter((plugin) => !order.includes(plugin))]
}

/** `GitHub Steam Stats`, `GitHub Steam Stats (2)`, `owner/repo Repository Card`. */
const AUTOMATIC = /^(.+) (?:Stats|Repository Card)(?: \(?(\d+)\)?)?$/

/**
 * A card's name as a person would say it. The editor names every card after its plugins, in
 * English and glued together ("GitHub Steam Stats"); that reads here as a list in the page's
 * language, and any other name as it was written. What is saved does not change.
 */
export function useCardTitle() {
  const locale = useLocale()
  const { pluginName } = usePluginText()

  const listPlugins = (plugins: string[]): string => {
    const names = plugins.map(pluginName)
    try {
      return new Intl.ListFormat(locale, { type: "conjunction" }).format(names)
    } catch {
      return names.join(", ")
    }
  }

  const cardTitle = (card: NamedCard): string => {
    const automatic = AUTOMATIC.exec(card.name)
    if (!automatic) return card.name
    const [, base, copy] = automatic
    const suffix = copy ? ` ${copy}` : ""
    if (/^[^\s/]+\/[^\s/]+$/.test(base!)) return base + suffix
    const plugins = pluginsOf(card)
    const saved = plugins.map((plugin) => pluginMeta(plugin)?.displayName ?? plugin)
    const itsPlugins = saved.join(" ").length === base!.length && saved.every((name) => base!.includes(name))
    return plugins.length > 0 && itsPlugins ? listPlugins(plugins) + suffix : card.name
  }

  return { cardTitle, listPlugins }
}
