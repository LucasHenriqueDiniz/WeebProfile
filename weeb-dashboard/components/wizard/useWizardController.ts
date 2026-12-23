/**
 * Wizard Controller Hook
 *
 * Extracts all business logic from Wizard component.
 * Returns computed values, handlers, and props for child components.
 */

import { useRouter } from "@/src/compat/next-navigation"
import { useMemo, useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { useWizardStore } from "@/stores/wizard-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { useWizardUIState } from "@/hooks/useWizardUIState"
import {
  selectEnabledPluginNames,
  selectPluginsWithSections,
  selectTotalSections,
  selectMissingConfigs,
} from "@/stores/wizard-selectors"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { ApiException, missingRequiredConfig, svgApi } from "@/lib/api"
import { debugWizard } from "@/lib/debug"
import { buildStyleUiConfig } from "@/lib/config/svg-config-helpers"
import { useTranslations } from "@/i18n/use-translations"

interface UseWizardControllerProps {
  isEditMode?: boolean
  editSvgId?: string
}

export function useWizardController({ isEditMode = false, editSvgId }: UseWizardControllerProps = {}) {
  const router = useRouter()
  const { toast } = useToast()
  const t = useTranslations("wizard.saveToast")
  const [isSaving, setIsSaving] = useState(false)

  // UX 2: Use persisted UI state for activeTab
  const { activeTab, setActiveTab } = useWizardUIState()

  const {
    plugins,
    pluginsOrder,
    style,
    size,
    theme,
    hideTerminalEmojis,
    hideTerminalHeader,
    hideTerminalCommand,
    fontFamily,
    terminalHeaderText,
    animations,
    customCss,
    customThemeColors,
    colorMode,
    setBasicInfo,
    reset,
  } = useWizardStore()

  // No reset on mount in edit mode: the edit page (dashboard.$id.edit.tsx) resets the
  // store and loads the SVG into it before mounting the wizard. A reset here ran after
  // that load whenever auth was slow, and opened the editor empty.

  // Computed values using canonical selectors
  const enabledPlugins = useMemo(() => {
    const enabled = selectEnabledPluginNames({ plugins, pluginsOrder })
    debugWizard("Enabled plugins:", enabled)
    return enabled
  }, [plugins, pluginsOrder])

  const totalSections = useMemo(() => {
    return selectTotalSections({ plugins, pluginsOrder })
  }, [plugins, pluginsOrder])

  const pluginsWithSections = useMemo(() => {
    return selectPluginsWithSections({ plugins, pluginsOrder })
  }, [plugins, pluginsOrder])

  // Get secrets presence from bootstrap store (no fetching here)
  const { missingSecrets: bootstrapMissingSecrets } = useWizardBootstrapStore()

  // Missing configs validation - use canonical selector that espelha backend criteria
  const missingConfigs = useMemo(() => {
    return selectMissingConfigs({ plugins, pluginsOrder }, { missingSecrets: bootstrapMissingSecrets })
  }, [plugins, pluginsOrder, bootstrapMissingSecrets])

  const hasMissingEssential = missingConfigs.length > 0

  // Handle finish/create
  const handleFinish = async () => {
    setIsSaving(true)
    // The editor opens before the list of saved keys arrives, and until then none is missing.
    await useWizardBootstrapStore.getState().bootstrap()
    const { missingSecrets } = useWizardBootstrapStore.getState()
    if (selectMissingConfigs({ plugins, pluginsOrder }, { missingSecrets }).length > 0) {
      setIsSaving(false)
      toast({
        title: t("incompleteTitle"),
        description: t("incompleteDescription"),
        variant: "destructive",
      })
      return
    }

    try {
      // 1. Build plugins_config (only plugin-specific configs: enabled, sections, username, requiredFields)
      const svgPluginsConfig: Record<string, any> = {}

      // Only include enabled plugins with sections in config
      pluginsOrder.forEach((pluginName) => {
        const plugin = plugins[pluginName]
        // Only include if enabled AND has sections
        if (plugin?.enabled && plugin.sections && plugin.sections.length > 0) {
          const metadata = (PLUGINS_METADATA as Record<string, any>)[pluginName]

          // Build plugin config with all non-sensitive fields
          const pluginConfig: Record<string, any> = {
            enabled: true,
            sections: plugin.sections,
          }

          // Add username if exists
          if (plugin.username) {
            pluginConfig.username = plugin.username
          }

          // Add other requiredFields (non-sensitive) if they exist
          if (metadata?.requiredFields) {
            metadata.requiredFields.forEach((field: string) => {
              const value = (plugin as any)[field]
              if (value && typeof value === "string" && value.trim()) {
                pluginConfig[field] = value.trim()
              }
            })
          }

          // Add sectionConfigs if they exist - only include configs for active sections
          if (plugin.sectionConfigs && Object.keys(plugin.sectionConfigs).length > 0) {
            const activeSectionConfigs: Record<string, any> = {}
            // Only include sectionConfigs for sections that are actually enabled
            plugin.sections.forEach((sectionName) => {
              if (plugin.sectionConfigs[sectionName]) {
                activeSectionConfigs[sectionName] = plugin.sectionConfigs[sectionName]
              }
            })
            // Only add if there are active section configs
            if (Object.keys(activeSectionConfigs).length > 0) {
              pluginConfig.sectionConfigs = activeSectionConfigs
            }
          }

          svgPluginsConfig[pluginName] = pluginConfig
        }
      })

      // 2. Build ui_config (only global flags: hideTerminal*, colorMode, animations, customThemeColors)
      const uiConfig = buildStyleUiConfig(theme, {
        hideTerminalEmojis,
        hideTerminalHeader,
        hideTerminalCommand,
        fontFamily,
        terminalHeaderText,
        colorMode,
        animations,
        customThemeColors,
      })

      // Validate that at least one enabled plugin has sections before creating
      if (pluginsWithSections.length === 0) {
        toast({
          title: t("invalidTitle"),
          description: t("invalidDescription"),
          variant: "destructive",
        })
        setIsSaving(false)
        return
      }

      // Generate name and slug automatically based on enabled plugins
      const enabledPluginNames = enabledPlugins
      const autoName =
        enabledPluginNames.length > 0
          ? `${enabledPluginNames
              .map(
                (n) =>
                  (PLUGINS_METADATA as Record<string, { displayName?: string }>)[n]?.displayName ??
                  n.charAt(0).toUpperCase() + n.slice(1)
              )
              .join(" ")} Stats`
          : "My Profile Stats"
      const autoSlug = autoName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")

      // Update store with generated name/slug
      setBasicInfo(autoName, autoSlug, true)

      // Ordem dos plugins - sempre persistida. A aba "Ordem" deixa o usuário definir
      // essa sequência explicitamente, então ela não pode depender de uma heurística
      // ("só salva se for diferente da ordem alfabética") que descartaria silenciosamente
      // uma ordem escolhida a mão que por acaso coincida com a alfabética.
      const orderedEnabledPlugins = pluginsOrder.filter((name) => enabledPluginNames.includes(name))

      // 3. Create/Update SVG (pluginsConfig has plugins only, uiConfig has global flags)
      const svgData: any = {
        name: autoName,
        entityType: "profile",
        artifactType: "profile_card",
        variant: "default",
        style,
        size,
        theme,
        customCss: customCss || null,
        pluginsConfig: svgPluginsConfig,
        uiConfig: uiConfig,
      }

      if (orderedEnabledPlugins.length > 0) {
        svgData.pluginsOrder = orderedEnabledPlugins.join(",")
      }

      const data = isEditMode && editSvgId ? await svgApi.update(editSvgId, svgData) : await svgApi.create(svgData)

      const svgId = data.svg.id

      // 2. Generate SVG automatically after creating
      toast({
        title: t("generatingTitle"),
        description: t("generatingDescription"),
      })

      try {
        const generateData = await svgApi.generate(svgId)

        // Check if generation was successful
        if (generateData.success && generateData.svg?.storageUrl) {
          const svgUrl = generateData.svg.storageUrl

          // 3. Success - show URL and redirect
          toast({
            title: t("doneTitle"),
            description: t(isEditMode ? "updatedDescription" : "createdDescription"),
          })

          // Reset wizard store after successful creation (only in creation mode)
          if (!isEditMode) {
            reset()
          }

          // Redirect to view page with URL
          router.push(`/dashboard/${svgId}?url=${encodeURIComponent(svgUrl)}`)
        } else {
          // Reset wizard store after creating (only in creation mode)
          if (!isEditMode) {
            reset()
          }

          // If no URL yet, redirect anyway (page will do polling)
          toast({
            title: t("savedTitle"),
            description: t("pendingDescription"),
          })
          router.push(`/dashboard/${svgId}`)
        }
      } catch (generateError) {
        // Reset wizard store even with error (only in creation mode)
        if (!isEditMode) {
          reset()
        }

        const missing = missingRequiredConfig(generateError)
        if (missing) {
          const missingList = missing
            .map((m) => {
              const secrets = m.missingSecrets?.map((s) => s.label || s.key).join(", ") || ""
              const fields = m.missingFields?.map((f) => f.label || f.field).join(", ") || ""
              const parts = [secrets, fields].filter(Boolean)
              return `${m.pluginName}: ${parts.join(", ")}`
            })
            .join("; ")

          toast({
            title: t("missingConfigTitle"),
            description: t("missingConfigDescription", { fields: missingList }),
            variant: "destructive",
          })
          // Don't redirect - let user fix the config
          return
        }

        // If generation fails, still redirect (page will show error)
        console.error("Error generating SVG:", generateError)
        toast({
          title: t("savedTitle"),
          description: t("generationFailedDescription"),
          variant: "default",
        })
        router.push(`/dashboard/${svgId}`)
      }
    } catch (error) {
      console.error(`Error ${isEditMode ? "updating" : "creating"} SVG:`, error)
      const errorMessage =
        error instanceof ApiException
          ? error.data.message || error.data.error || error.message
          : error instanceof Error
            ? error.message
            : t(isEditMode ? "updateError" : "createError")

      toast({
        title: t("errorTitle"),
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Stats for header
  const stats = useMemo(() => {
    if (enabledPlugins.length === 0) return undefined
    return {
      style,
      theme,
      plugins: enabledPlugins.length,
      sections: totalSections,
    }
  }, [enabledPlugins.length, style, theme, totalSections])

  // Footer props
  const footerProps = useMemo(
    () => ({
      onFinish: handleFinish,
      isSaving,
      hasMissingEssential,
      missingConfigs,
      canFinish: pluginsWithSections.length > 0,
    }),
    [handleFinish, isSaving, hasMissingEssential, missingConfigs, pluginsWithSections.length]
  )

  return {
    // State
    activeTab,
    setActiveTab,

    // Computed
    stats,
    enabledPlugins,
    totalSections,
    pluginsWithSections,
    missingConfigs,
    hasMissingEssential,

    // Handlers
    handleFinish,

    // Props for child components
    footerProps,
  }
}
