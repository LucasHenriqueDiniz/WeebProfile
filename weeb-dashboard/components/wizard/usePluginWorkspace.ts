"use client"

/**
 * Shared state for the plugin workspace (the plugin strip and the drawer's plugin panel):
 * the selection, the unlock/save flow of secrets and the missing-config validation. One
 * hook called once, its result passed down as props, so the strip and the drawer cannot
 * hold desynced copies.
 */

import { useMemo, useState, useEffect, useCallback } from "react"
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
import { useWizardUIState } from "@/hooks/useWizardUIState"
import { accountKeys } from "@/lib/plugins/required-fields"
import { usePluginKeys } from "./usePluginKeys"

export function usePluginWorkspace() {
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

  const keys = usePluginKeys()
  const { handleKeyChange } = keys

  const enabledPlugins = useMemo(() => {
    return selectEnabledPluginNames({ plugins, pluginsOrder })
  }, [plugins, pluginsOrder])

  const { profile, essentialConfigs } = useProfileConfig(enabledPlugins)

  const { secretsPresence, missingSecrets, refreshSecretsPresence } = useWizardBootstrapStore()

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

  const handleEssentialConfigChange = useCallback(
    (plugin: string, key: string, value: string) => {
      handleKeyChange(plugin, key, value)
      if (!accountKeys(getPluginMetadata(plugin)).includes(key)) setPluginRequiredField(plugin, key, value)
    },
    [setPluginRequiredField, handleKeyChange]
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
    ...keys,
    handleEssentialConfigChange,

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
