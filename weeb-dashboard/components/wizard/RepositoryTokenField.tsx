"use client"

import { useState } from "react"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginI18n } from "@/lib/plugins/i18n-helper"
import { cn } from "@/lib/utils"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { SecretInput } from "./SecretInput"
import { UnlockKeyDialog } from "./UnlockKeyDialog"
import { usePluginKeys } from "./usePluginKeys"

const FIELD = PLUGINS_METADATA.github_repo.essentialConfigKeysMetadata[0]!

/**
 * The GitHub token of a repository card. It is the one the GitHub plugin of a profile card
 * uses, and could only be saved there: someone whose first card was of a repository had no
 * way to save it.
 */
export function RepositoryTokenField() {
  const t = useTranslations("wizard.plugins")
  const { tWithFallback } = usePluginI18n()
  const { secretsPresence, missingSecrets } = useWizardBootstrapStore()
  const keys = usePluginKeys()
  const [token, setToken] = useState("")

  const saved = secretsPresence.github_repo?.[FIELD.key]
  const isMissing = missingSecrets.some((missing) => missing.pluginName === "github_repo")
  // An account can still have a token saved for repository cards alone, and they read that
  // one first: saving next to it would change nothing.
  const plugin = saved?.exists && !saved.shared ? "github_repo" : "github"
  const configKey = `${plugin}.${FIELD.key}`

  const text = (name: "label" | "description" | "placeholder") =>
    tWithFallback(FIELD.i18nKey[name].replace(/^plugins\./, ""), FIELD[name])

  return (
    <div
      className={cn(
        "space-y-1 rounded-xl border-2 p-3.5 transition-colors",
        isMissing
          ? "border-amber-600 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/20"
          : "border-foreground/20 bg-muted/30"
      )}
    >
      <SecretInput
        plugin={plugin}
        label={text("label")}
        realValue={token}
        exists={saved?.exists ?? false}
        updatedAt={saved?.updatedAt}
        onChange={setToken}
        onSave={async () => {
          if (await keys.handleEssentialConfigSave(plugin, FIELD.key, token)) setToken("")
        }}
        onUnlock={() => keys.handleUnlockConfig(plugin, FIELD.key)}
        unlocked={keys.unlockedConfigs.has(configKey)}
        saving={keys.savingConfigs.has(configKey)}
        saved={keys.savedConfigs.has(configKey)}
        isMissing={isMissing}
        helpUrl={FIELD.helpUrl}
        placeholder={text("placeholder")}
      />
      <p className="text-xs text-muted-foreground">{text("description")}</p>
      {isMissing && (
        <p className="text-xs font-medium text-destructive">
          {text("label")} {t("requiredFields.required")}
        </p>
      )}
      <UnlockKeyDialog
        unlockDialog={keys.unlockDialog}
        setUnlockDialog={keys.setUnlockDialog}
        confirmUnlock={keys.confirmUnlock}
      />
    </div>
  )
}
