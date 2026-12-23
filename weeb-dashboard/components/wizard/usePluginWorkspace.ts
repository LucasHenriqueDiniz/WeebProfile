"use client"

/**
 * Shared state of the profile editor: what is open in it, what goes on the card, the unlock
 * and save flow of keys, and what is missing. One hook called once, its result passed down as
 * props, so the list of the card, the catalogue and the preview cannot hold desynced copies.
 */

import { useMemo, useState, useEffect, useCallback } from "react"
import { useShallow } from "zustand/react/shallow"
import { useProfileConfig } from "@/hooks/useProfileConfig"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { getPluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { useWizardStore } from "@/stores/wizard-store"
import { selectEnabledPluginNames, selectMissingConfigs } from "@/stores/wizard-selectors"
import { useWizardUIState } from "@/hooks/useWizardUIState"
import { accountKeys } from "@/lib/plugins/required-fields"
import { usePluginKeys } from "./usePluginKeys"

/** A field to bring into view and focus. `at` tells one request from the next for the same field. */
export interface FieldFocus {
  plugin: string
  field: string
  at: number
}

/**
 * `card`: the id of the card being edited, none for a new one. A new card opens on the
 * catalogue; a saved one on the list of what it has.
 */
export function usePluginWorkspace({ card }: { card?: string } = {}) {
  const { plugins, pluginsOrder, style } = useWizardStore(
    useShallow((state) => ({
      plugins: state.plugins,
      pluginsOrder: state.pluginsOrder,
      style: state.style,
    }))
  )
  const setPluginRequiredField = useWizardStore((state) => state.setPluginRequiredField)
  const setPluginConfig = useWizardStore((state) => state.setPluginConfig)
  const reorderPlugins = useWizardStore((state) => state.reorderPlugins)
  const setSectionConfig = useWizardStore((state) => state.setSectionConfig)
  const setPluginsHaveMissingEssentialConfigs = useWizardStore((state) => state.setPluginsHaveMissingEssentialConfigs)

  const [showProfileModal, setShowProfileModal] = useState(false)

  const view = useWizardUIState(card ?? "new", card ? "order" : "plugins")
  const { selectedPlugin, open } = view
  const [fieldFocus, setFieldFocus] = useState<FieldFocus | null>(null)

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

  /** Opens the plugin with the cursor in one of its fields. */
  const goToField = useCallback(
    (plugin: string, field: string) => {
      open(plugin)
      setFieldFocus({ plugin, field, at: Date.now() })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  /**
   * A plugin is on the card while it has a section there. The first one puts it at the end of
   * the card, where the person sees it arrive, and without the last one it leaves; its account
   * and the options of its sections stay for when it comes back.
   */
  const setSections = useCallback(
    (plugin: string, sections: string[]) => {
      const { plugins, pluginsOrder } = useWizardStore.getState()
      const wasOn = !!plugins[plugin]?.enabled && (plugins[plugin]?.sections?.length ?? 0) > 0
      setPluginConfig(plugin, { enabled: sections.length > 0, sections })
      if (!wasOn && sections.length > 0) reorderPlugins([...pluginsOrder.filter((name) => name !== plugin), plugin])
    },
    [setPluginConfig, reorderPlugins]
  )

  const toggleSection = useCallback(
    (plugin: string, section: string) => {
      const state = useWizardStore.getState().plugins[plugin]
      const current = state?.enabled ? (state.sections ?? []) : []
      setSections(plugin, current.includes(section) ? current.filter((id) => id !== section) : [...current, section])
    },
    [setSections]
  )

  const handleEssentialConfigChange = useCallback(
    (plugin: string, key: string, value: string) => {
      handleKeyChange(plugin, key, value)
      if (!accountKeys(getPluginMetadata(plugin)).includes(key)) setPluginRequiredField(plugin, key, value)
    },
    [setPluginRequiredField, handleKeyChange]
  )

  return {
    // Data
    plugins,
    pluginsOrder,
    style,
    enabledPlugins,
    missingConfigs,
    essentialConfigs,
    secretsPresence,
    profile,

    // What is open
    view,
    selectedPlugin,
    fieldFocus,
    goToField,

    // Unlock/save flow
    ...keys,
    handleEssentialConfigChange,

    // What goes on the card
    setSections,
    toggleSection,
    setPluginRequiredField,
    setSectionConfig,

    // Profile modal
    showProfileModal,
    setShowProfileModal,
    refreshSecretsPresence,
  }
}

export type PluginWorkspace = ReturnType<typeof usePluginWorkspace>
