import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginI18n } from "./i18n-helper"

interface FieldMeta {
  key: string
  label: string
  i18nKey?: { label?: string }
}

interface PluginMeta {
  displayName: string
  i18nKey?: { displayName?: string }
  essentialConfigKeysMetadata: FieldMeta[]
  sections: Array<{ configOptions?: FieldMeta[] }>
}

/** A plugin's name and the label of one of its fields, as the plugin's card writes them. */
export function usePluginLabels() {
  const t = useTranslations("wizard.plugins")
  const { tWithFallback } = usePluginI18n()
  const metadataOf = (plugin: string) => (PLUGINS_METADATA as unknown as Record<string, PluginMeta>)[plugin]
  const translated = (key: string | undefined, text: string) =>
    key ? tWithFallback(key.replace(/^plugins\./, ""), text) : text

  const pluginName = (plugin: string): string => {
    const metadata = metadataOf(plugin)
    return metadata ? translated(metadata.i18nKey?.displayName, metadata.displayName) : plugin
  }

  const fieldLabel = (plugin: string, field: string): string => {
    const metadata = metadataOf(plugin)
    const declared = [
      ...(metadata?.essentialConfigKeysMetadata ?? []),
      ...(metadata?.sections ?? []).flatMap((section) => section.configOptions ?? []),
    ].find((meta) => meta.key === field)
    if (declared) return translated(declared.i18nKey?.label, declared.label)
    if (field === "username") return t("usernameLabel", { plugin: pluginName(plugin) })
    return field.replace(/([A-Z])/g, " $1").trim()
  }

  return { pluginName, fieldLabel }
}
