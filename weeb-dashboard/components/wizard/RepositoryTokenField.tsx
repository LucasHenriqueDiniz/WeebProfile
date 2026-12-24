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

const PLUGIN = "github_repo"
const FIELD = PLUGINS_METADATA[PLUGIN].essentialConfigKeysMetadata[0]!
/** The input's id, for whoever leads to it. */
export const REPOSITORY_TOKEN_FIELD = "repo-token"
const CONFIG_KEY = `${PLUGIN}.${FIELD.key}`

/**
 * The GitHub token of a repository card. It is the one the GitHub plugin of a profile card
 * uses, and could only be saved there: someone whose first card was of a repository had no
 * way to save it.
 */
export function RepositoryTokenField({ problem }: { problem?: string }) {
  const t = useTranslations("wizard.plugins")
  const { tWithFallback } = usePluginI18n()
  const { secretsPresence, missingSecrets } = useWizardBootstrapStore()
  const keys = usePluginKeys()
  const [token, setToken] = useState("")
  const [solved, setSolved] = useState(false)

  const saved = secretsPresence[PLUGIN]?.[FIELD.key]
  const isMissing = missingSecrets.some((missing) => missing.pluginName === PLUGIN)

  const text = (name: "label" | "description" | "placeholder") =>
    tWithFallback(FIELD.i18nKey[name].replace(/^plugins\./, ""), FIELD[name])

  return (
    <div
      className={cn(
        "space-y-1.5 rounded-2xl border-2 bg-card p-4",
        isMissing || problem ? "border-foreground" : "border-border"
      )}
    >
      {problem && !solved && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-[14px] font-bold text-destructive">
          {problem}
        </p>
      )}
      <SecretInput
        id={REPOSITORY_TOKEN_FIELD}
        label={text("label")}
        realValue={token}
        exists={saved?.exists ?? false}
        updatedAt={saved?.updatedAt}
        onChange={setToken}
        onSave={async () => {
          if (!(await keys.handleEssentialConfigSave(PLUGIN, FIELD.key, token))) return
          setToken("")
          setSolved(true)
        }}
        onUnlock={() => keys.handleUnlockConfig(PLUGIN, FIELD.key)}
        unlocked={keys.unlockedConfigs.has(CONFIG_KEY)}
        saving={keys.savingConfigs.has(CONFIG_KEY)}
        saved={keys.savedConfigs.has(CONFIG_KEY)}
        isMissing={isMissing}
        helpUrl={FIELD.helpUrl}
        placeholder={text("placeholder")}
      />
      <p className="text-[13px] leading-snug text-muted-foreground">{text("description")}</p>
      {isMissing && (
        <p className="text-[13px] font-bold">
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
