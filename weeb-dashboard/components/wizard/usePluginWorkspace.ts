"use client"

/**
 * Shared state for the plugin workspace (the plugin strip and the drawer's plugin panel):
 * the selection, the unlock/save flow of secrets and the missing-config validation. One
 * hook called once, its result passed down as props, so the strip and the drawer cannot
 * hold desynced copies.
 */

import { useMemo, useState, useEffect, useCallback } from "react"
import type { i18n as I18n } from "i18next"
import { useTranslation } from "react-i18next"
import { useShallow } from "zustand/react/shallow"
import { useProfileConfig } from "@/hooks/useProfileConfig"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import {
  getPluginMetadata,
  getPluginsGroupedByCategory,
  type PluginCategory,
} from "@weeb/weeb-plugins/plugins/metadata"
import { useWizardStore } from "@/stores/wizard-store"
import { selectEnabledPluginNames, selectMissingConfigs } from "@/stores/wizard-selectors"
import { profileApi } from "@/lib/api/client"
import { useToast } from "@/hooks/use-toast"
import { useWizardUIState } from "@/hooks/useWizardUIState"

/** The name the field has on screen: a key's id ("pat") appears nowhere else. */
function keyLabel(plugin: string, key: string, i18n: I18n): string {
  const field = getPluginMetadata(plugin)?.essentialConfigKeysMetadata.find((field) => field.key === key)
  if (!field) return key
  return field.i18nKey?.label ? i18n.t(field.i18nKey.label, { defaultValue: field.label }) : field.label
}

export function usePluginWorkspace() {
  const { toast } = useToast()
  const { i18n } = useTranslation()
  // Asks for the language when the toast shows: it can change while a save is under way.
  const t = useCallback(
    (key: string, params?: Record<string, unknown>): string => i18n.t(`wizard.secrets.${key}`, params),
    [i18n]
  )
  const { plugins, pluginsOrder, style } = useWizardStore(
    useShallow((state) => ({
      plugins: state.plugins,
      pluginsOrder: state.pluginsOrder,
      style: state.style,
    }))
  )
  const setPluginRequiredField = useWizardStore((state) => state.setPluginRequiredField)
  const togglePlugin = useWizardStore((state) => state.togglePlugin)
  const setPluginSections = useWizardStore((state) => state.setPluginSections)
  const setSectionConfig = useWizardStore((state) => state.setSectionConfig)
  const setPluginsHaveMissingEssentialConfigs = useWizardStore((state) => state.setPluginsHaveMissingEssentialConfigs)

  const [showProfileModal, setShowProfileModal] = useState(false)

  const uiState = useWizardUIState()
  const { selectedPlugin, setSelectedPlugin } = uiState

  const [unlockedConfigs, setUnlockedConfigs] = useState<Set<string>>(new Set())
  const [unlockDialog, setUnlockDialog] = useState<{ plugin: string; key: string } | null>(null)
  const [savingConfigs, setSavingConfigs] = useState<Set<string>>(new Set())
  const [savedConfigs, setSavedConfigs] = useState<Set<string>>(new Set())

  const enabledPlugins = useMemo(() => {
    return selectEnabledPluginNames({ plugins, pluginsOrder })
  }, [plugins, pluginsOrder])

  const { profile, essentialConfigs } = useProfileConfig(enabledPlugins)

  const { secretsPresence, missingSecrets, bootstrap, refreshSecretsPresence, updateSecretsPresenceOptimistic } =
    useWizardBootstrapStore()

  const missingConfigs = useMemo(() => {
    return selectMissingConfigs({ plugins, pluginsOrder }, { missingSecrets })
  }, [plugins, pluginsOrder, missingSecrets])

  useEffect(() => {
    setPluginsHaveMissingEssentialConfigs(missingConfigs.length > 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingConfigs.length])

  useEffect(() => {
    const handleOpenProfileConfig = () => setShowProfileModal(true)
    window.addEventListener("openProfileConfig", handleOpenProfileConfig)
    return () => window.removeEventListener("openProfileConfig", handleOpenProfileConfig)
  }, [])

  const groupedPlugins = useMemo(() => getPluginsGroupedByCategory(), [])

  const allPlugins = useMemo(() => {
    return Object.entries(groupedPlugins).flatMap(([catId, categoryPlugins]) =>
      categoryPlugins.map((plugin) => ({
        ...plugin,
        categoryId: catId as PluginCategory,
      }))
    )
  }, [groupedPlugins])

  const selectedPluginEntry = useMemo(() => {
    if (!selectedPlugin) return null
    return allPlugins.find((p) => p.name === selectedPlugin) ?? null
  }, [allPlugins, selectedPlugin])

  // With nothing selected yet the drawer would open on "select a plugin": open the first
  // plugin in use, or GitHub, so its sections and their previews are there to read.
  // Selecting does not turn it on. Phones too: the drawer is what they open on.
  useEffect(() => {
    if (selectedPlugin) return
    const first =
      enabledPlugins[0] ?? (allPlugins.some((plugin) => plugin.name === "github") ? "github" : allPlugins[0]?.name)
    if (first) setSelectedPlugin(first)
  }, [selectedPlugin, enabledPlugins, allPlugins, setSelectedPlugin])

  const toggleSection = useCallback(
    (pluginName: string, sectionId: string) => {
      const currentSections = plugins[pluginName]?.sections || []
      const newSections = currentSections.includes(sectionId)
        ? currentSections.filter((id) => id !== sectionId)
        : [...currentSections, sectionId]
      setPluginSections(pluginName, newSections)
    },
    [plugins, setPluginSections]
  )

  const handleUnlockConfig = useCallback((plugin: string, key: string) => {
    setUnlockDialog({ plugin, key })
  }, [])

  const confirmUnlock = useCallback(() => {
    if (!unlockDialog) return
    const { plugin, key } = unlockDialog
    setUnlockedConfigs((prev) => new Set(prev).add(`${plugin}.${key}`))
    setUnlockDialog(null)
  }, [unlockDialog])

  const handleEssentialConfigChange = useCallback(
    (plugin: string, key: string, value: string) => {
      setPluginRequiredField(plugin, key, value)
    },
    [setPluginRequiredField]
  )

  const handleEssentialConfigSave = useCallback(
    async (plugin: string, key: string, value: string) => {
      const configKey = `${plugin}.${key}`
      if (!value.trim()) {
        toast({ title: t("emptyTitle"), description: t("emptyDescription"), variant: "destructive" })
        return
      }

      setSavingConfigs((prev) => new Set(prev).add(configKey))
      try {
        // On a slow connection the field is there before the list of saved keys. Saving
        // without it replaced a saved key with no warning.
        await bootstrap()
        const { initialized, secretsPresence } = useWizardBootstrapStore.getState()
        if (!initialized) throw new Error("The list of saved keys could not be read")
        if (secretsPresence[plugin]?.[key]?.exists && !unlockedConfigs.has(configKey)) {
          toast({ title: t("lockedTitle"), description: t("lockedDescription"), variant: "destructive" })
          return
        }

        updateSecretsPresenceOptimistic(plugin, key)
        await profileApi.updateEssentialConfig(plugin, key, value)
        setSavedConfigs((prev) => new Set(prev).add(configKey))
        toast({ title: t("savedTitle"), description: t("savedDescription", { field: keyLabel(plugin, key, i18n) }) })
        setTimeout(() => {
          setSavedConfigs((prev) => {
            const next = new Set(prev)
            next.delete(configKey)
            return next
          })
        }, 2000)
        // The server says what else this key covers: github_repo reads github's token.
        await refreshSecretsPresence()
      } catch (error) {
        console.error("Error saving essential config:", error)
        await refreshSecretsPresence()
        toast({
          title: t("errorTitle"),
          description: t("errorDescription"),
          variant: "destructive",
        })
      } finally {
        setSavingConfigs((prev) => {
          const next = new Set(prev)
          next.delete(configKey)
          return next
        })
      }
    },
    [unlockedConfigs, bootstrap, updateSecretsPresenceOptimistic, refreshSecretsPresence, toast, t, i18n]
  )

  const hasMissingEssential = missingConfigs.length > 0

  return {
    // Data
    plugins,
    style,
    allPlugins,
    enabledPlugins,
    selectedPlugin,
    selectedPluginEntry,
    missingConfigs,
    hasMissingEssential,
    essentialConfigs,
    secretsPresence,
    profile,

    setSelectedPlugin,

    // Unlock/save flow
    unlockedConfigs,
    unlockDialog,
    setUnlockDialog,
    savingConfigs,
    savedConfigs,
    confirmUnlock,
    handleUnlockConfig,
    handleEssentialConfigChange,
    handleEssentialConfigSave,

    // Plugin/section actions
    togglePlugin,
    toggleSection,
    setPluginRequiredField,
    setSectionConfig,
    setPluginSections,

    // Profile modal
    showProfileModal,
    setShowProfileModal,
    refreshSecretsPresence,
  }
}

export type PluginWorkspace = ReturnType<typeof usePluginWorkspace>
