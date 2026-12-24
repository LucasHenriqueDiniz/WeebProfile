import { PLUGINS_METADATA, type PluginMetadata, type PluginSection } from "@weeb/weeb-plugins/plugins/metadata"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginI18n } from "./i18n-helper"

export const pluginMeta = (plugin: string): PluginMetadata | undefined =>
  (PLUGINS_METADATA as unknown as Record<string, PluginMetadata>)[plugin]

export const sectionMeta = (plugin: string, section: string): PluginSection | undefined =>
  pluginMeta(plugin)?.sections.find((item) => item.id === section)

type Keyed = { i18nKey?: { displayName?: string; name?: string; description?: string } }

/** The names and descriptions of plugins, sections and categories, in the reader's language. */
export function usePluginText() {
  const { tWithFallback } = usePluginI18n()
  const tCategory = useTranslations("landing.plugins.categories")
  const translated = (key: string | undefined, text: string) =>
    key ? tWithFallback(key.replace(/^plugins\./, ""), text) : text

  return {
    translate: tWithFallback,
    categoryName: (category: string) => tCategory(category),
    pluginName: (plugin: string) => {
      const meta = pluginMeta(plugin)
      return meta ? translated((meta as Keyed).i18nKey?.displayName, meta.displayName) : plugin
    },
    pluginDescription: (plugin: string) => {
      const meta = pluginMeta(plugin)
      return meta ? translated((meta as Keyed).i18nKey?.description, meta.description) : ""
    },
    sectionName: (plugin: string, section: string) => {
      const meta = sectionMeta(plugin, section)
      return meta ? translated((meta as Keyed).i18nKey?.name, meta.name) : section
    },
    sectionDescription: (plugin: string, section: string) => {
      const meta = sectionMeta(plugin, section)
      return meta?.description ? translated((meta as Keyed).i18nKey?.description, meta.description) : ""
    },
  }
}
