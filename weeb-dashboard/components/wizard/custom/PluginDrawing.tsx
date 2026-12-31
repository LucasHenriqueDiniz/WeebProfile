"use client"

import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { CUSTOM_SECTION, type CustomOptions, type DrawingValues, mayHavePhoneVersion } from "@weeb/weeb-plugins/custom"
import { PluginManager } from "@weeb/weeb-plugins/plugins/manager"
import { getSectionConfigOptions, type PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { useTranslations } from "@/i18n/use-translations"
import { aiRequest } from "@/lib/custom/ai-request"
import { languageName } from "@/lib/custom/language-name"
import { knownErrorText } from "@/lib/plugins/generation-error"
import { usePluginI18n } from "@/lib/plugins/i18n-helper"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { readSampleValues } from "@/lib/preview/sample-values"
import { loadDrawingValues, useDrawingValues, usePersonValues } from "@/stores/drawing-values-store"
import { useThemeStore } from "@/stores/theme-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { useWizardStore } from "@/stores/wizard-store"
import { drawingRequest } from "../useCardDrawingValues"
import type { PluginWorkspace } from "../usePluginWorkspace"
import { CustomPanel } from "./CustomPanel"
import { useDrawingTheme } from "./useDrawingTheme"
import { WhoseData } from "./WhoseData"

/** The sample's values with embedded pictures, as a card shown as an image takes them. */
function useSample(plugin: string) {
  const [sample, setSample] = useState<DrawingValues>({})
  useEffect(() => {
    let here = true
    const username = (pluginMeta(plugin) as { exampleConfig?: { username?: string } } | undefined)?.exampleConfig
      ?.username
    readSampleValues(plugin, { username }, { embedded: true })
      .then((values) => here && setSample(values))
      .catch((error) => console.error(`Could not read the sample data of ${plugin}:`, error))
    return () => {
      here = false
    }
  }, [plugin])
  return sample
}

/** The Custom section of one plugin: reads the plugin and the card, and gives them to the panel. */
export function PluginDrawing({ workspace, plugin }: { workspace: PluginWorkspace; plugin: string }) {
  const t = useTranslations("wizard.custom")
  const { i18n, t: tRoot } = useTranslation()
  const { pluginName } = usePluginText()
  const { tWithFallback } = usePluginI18n()
  const source = PluginManager.getInstance().get(plugin)!.custom!
  const { status, values, problem } = useDrawingValues(plugin)
  const person = usePersonValues()[plugin]
  const sample = useSample(plugin)
  const theme = useDrawingTheme(useThemeStore((state) => state.resolvedTheme))
  const size = useWizardStore((state) => state.size)
  const phone = useWizardStore(mayHavePhoneVersion)

  const option = getSectionConfigOptions(plugin as keyof typeof PLUGINS_METADATA, CUSTOM_SECTION).find(
    (each) => each.key === "custom_design"
  ) as { i18nKey?: { options?: Record<string, string> } } | undefined
  const designs = useMemo(
    () =>
      source.designs.map((design) => {
        const key = option?.i18nKey?.options?.[design.id]
        return {
          id: design.id,
          name: key ? tWithFallback(key.replace(/^plugins\./, ""), design.name) : design.name,
          picture: design.half,
          code: (size === "full" && design.full) || design.half,
        }
      }),
    // The metadata's option is the same one, and the language changes the names
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, size, i18n.language]
  )

  const missing = workspace.missingConfigs.find((each) => each.plugin === plugin)
  const retry = () => {
    const { plugins } = useWizardStore.getState()
    const { missingSecrets, secretsPresence } = useWizardBootstrapStore.getState()
    loadDrawingValues(plugin, plugins[plugin]!, {
      again: true,
      ...drawingRequest(plugin, { plugins, missingSecrets, secretsPresence }),
    })
  }

  return (
    <CustomPanel
      pluginName={pluginName(plugin)}
      designs={designs}
      items={source.items}
      sample={sample}
      values={values}
      pictureValues={person ?? (Object.keys(sample).length ? sample : values)}
      real={status === "ready" && !missing}
      loading={status === "loading"}
      notice={
        <WhoseData
          status={status}
          // The plugins write in English; the failures a person meets have a translation
          problem={problem && (knownErrorText(plugin, problem, tRoot) ?? <span lang="en">{problem}</span>)}
          onFillAccount={missing ? () => workspace.goToField(plugin, missing.field) : undefined}
          onRetry={retry}
        />
      }
      options={(workspace.plugins[plugin]?.sectionConfigs?.[CUSTOM_SECTION] ?? NONE) as CustomOptions}
      onChange={(options) => workspace.setSectionConfig(plugin, CUSTOM_SECTION, { ...options })}
      idea={t(`ask.ideas.${plugin}`)}
      request={(idea) =>
        aiRequest({
          plugin: pluginName(plugin),
          values,
          items: source.items,
          idea,
          width: 415,
          language: languageName(i18n.language),
        })
      }
      width={415}
      scope={`c_${plugin}`}
      memory={`${workspace.card}:c_${plugin}`}
      phone={phone}
      theme={theme}
    />
  )
}

const NONE = {}
