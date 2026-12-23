"use client"

import { useCallback, useState } from "react"
import type { i18n as I18n } from "i18next"
import { useTranslation } from "react-i18next"
import { getPluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { profileApi } from "@/lib/api/client"
import { useToast } from "@/hooks/use-toast"
import { ESSENTIAL_CONFIG_ALIASES } from "@/functions/api/_shared/essential-config-aliases"

/** The name the field has on screen: a key's id ("pat") appears nowhere else. */
function keyLabel(plugin: string, key: string, i18n: I18n): string {
  const field = getPluginMetadata(plugin)?.essentialConfigKeysMetadata.find((field) => field.key === key)
  if (!field) return key
  return field.i18nKey?.label ? i18n.t(field.i18nKey.label, { defaultValue: field.label }) : field.label
}

/**
 * Saving plugin keys and tokens, for a SecretInput: a key that exists has to be unlocked,
 * through UnlockKeyDialog, before another one replaces it. The profile editor and the
 * repository one share it.
 */
export function usePluginKeys() {
  const { toast } = useToast()
  const { i18n } = useTranslation()
  // Asks for the language when the toast shows: it can change while a save is under way.
  const t = useCallback(
    (key: string, params?: Record<string, unknown>): string => i18n.t(`wizard.secrets.${key}`, params),
    [i18n]
  )
  const { bootstrap, refreshSecretsPresence, updateSecretsPresenceOptimistic } = useWizardBootstrapStore()

  const [unlockedConfigs, setUnlockedConfigs] = useState<Set<string>>(new Set())
  const [unlockDialog, setUnlockDialog] = useState<{ plugin: string; key: string } | null>(null)
  const [savingConfigs, setSavingConfigs] = useState<Set<string>>(new Set())
  const [savedConfigs, setSavedConfigs] = useState<Set<string>>(new Set())
  /** What is typed in each field and not saved yet, by `plugin.key`. */
  const [typedKeys, setTypedKeys] = useState<Record<string, string>>({})

  const handleKeyChange = useCallback((plugin: string, key: string, value: string) => {
    setTypedKeys((prev) => ({ ...prev, [`${plugin}.${key}`]: value }))
  }, [])

  const handleUnlockConfig = useCallback((plugin: string, key: string) => {
    setUnlockDialog({ plugin, key })
  }, [])

  const confirmUnlock = useCallback(() => {
    if (!unlockDialog) return
    const { plugin, key } = unlockDialog
    setUnlockedConfigs((prev) => new Set(prev).add(`${plugin}.${key}`))
    setUnlockDialog(null)
  }, [unlockDialog])

  /** Whether it was saved; if not, a toast says why. */
  const handleEssentialConfigSave = useCallback(
    async (plugin: string, key: string, value: string): Promise<boolean> => {
      const configKey = `${plugin}.${key}`
      if (!value.trim()) {
        toast({ title: t("emptyTitle"), description: t("emptyDescription"), variant: "destructive" })
        return false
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
          return false
        }

        // A repository card reads the GitHub plugin's token, unless the account still has one
        // saved for repository cards alone, which it reads first: saving next to that one
        // would change nothing. Only the list says which it is.
        const own = secretsPresence[plugin]?.[key]
        const owner = own?.exists && !own.shared ? plugin : (ESSENTIAL_CONFIG_ALIASES[plugin] ?? plugin)
        await profileApi.updateEssentialConfig(owner, key, value)
        updateSecretsPresenceOptimistic(owner, key)
        setSavedConfigs((prev) => new Set(prev).add(configKey))
        // Locked again: the dialog let one value through, not the ones after it. And empty,
        // for the next key typed there not to be added to this one.
        setUnlockedConfigs((prev) => {
          const next = new Set(prev)
          next.delete(configKey)
          return next
        })
        setTypedKeys(({ [configKey]: _saved, ...rest }) => rest)
        toast({ title: t("savedTitle"), description: t("savedDescription", { field: keyLabel(plugin, key, i18n) }) })
        setTimeout(() => {
          setSavedConfigs((prev) => {
            const next = new Set(prev)
            next.delete(configKey)
            return next
          })
        }, 2000)
        // Without an answer, the update above stands.
        await refreshSecretsPresence()
        return true
      } catch (error) {
        console.error("Error saving essential config:", error)
        await refreshSecretsPresence()
        toast({
          title: t("errorTitle"),
          description: t("errorDescription"),
          variant: "destructive",
        })
        return false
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

  return {
    unlockedConfigs,
    unlockDialog,
    setUnlockDialog,
    savingConfigs,
    savedConfigs,
    typedKeys,
    confirmUnlock,
    handleUnlockConfig,
    handleKeyChange,
    handleEssentialConfigSave,
  }
}
