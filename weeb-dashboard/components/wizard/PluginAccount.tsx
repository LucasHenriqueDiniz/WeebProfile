"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Check, ExternalLink, HelpCircle } from "lucide-react"
import type { PluginMetadata, SectionConfigOption } from "@weeb/weeb-plugins/plugins/metadata"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginLabels } from "@/lib/plugins/field-label"
import { publicRequiredFields } from "@/lib/plugins/required-fields"
import { usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import type { PluginConfig } from "@/stores/wizard-store"
import { SecretInput } from "./SecretInput"
import type { FieldFocus } from "./usePluginWorkspace"

interface KeyMeta {
  key: string
  label: string
  type?: string
  description?: string
  placeholder?: string
  helpUrl?: string
  i18nKey?: { label?: string; description?: string; placeholder?: string }
}

export interface PluginAccountProps {
  plugin: PluginMetadata
  state: PluginConfig
  unlockedConfigs: Set<string>
  savingConfigs: Set<string>
  savedConfigs: Set<string>
  /** Keys typed and not saved yet, by `plugin.key`. */
  typedKeys: Record<string, string>
  secretsPresence?: Record<string, Record<string, { exists: boolean; updatedAt?: string }>>
  missingConfigs: Array<{ plugin: string; field: string; label: string }>
  /** The field to bring into view, when the person asked for what is missing. */
  fieldFocus?: FieldFocus | null
  /** Why the platform refused what is saved here, when the card's last update failed over it. */
  problem?: ReactNode
  onEssentialConfigChange: (plugin: string, key: string, value: string) => void
  onEssentialConfigSave: (plugin: string, key: string, value: string) => Promise<boolean>
  onUnlockConfig: (plugin: string, key: string) => void
  onSetPluginRequiredField: (plugin: string, field: string, value: string) => void
}

const fieldId = (plugin: string, field: string) => `account-${plugin}-${field}`

/**
 * Whose data the plugin shows: the user on that platform and the key it asks for. Once all of
 * it is there it folds into a line, so that the sections are what the page is about.
 */
export function PluginAccount({
  plugin,
  state,
  unlockedConfigs,
  savingConfigs,
  savedConfigs,
  typedKeys,
  secretsPresence,
  missingConfigs,
  fieldFocus,
  problem: refused,
  onEssentialConfigChange,
  onEssentialConfigSave,
  onUnlockConfig,
  onSetPluginRequiredField,
}: PluginAccountProps) {
  const t = useTranslations("wizard.editor")
  const tPlugins = useTranslations("wizard.plugins")
  const tSecrets = useTranslations("wizard.secrets")
  const { fieldLabel } = usePluginLabels()
  const { translate, pluginName } = usePluginText()
  const id = plugin.name
  const values = state as unknown as Record<string, unknown>
  const textOf = (field: string) => (typeof values[field] === "string" ? (values[field] as string) : "")

  const keys = plugin.essentialConfigKeysMetadata as unknown as KeyMeta[]
  const publicFields = publicRequiredFields(plugin)
  const presence = secretsPresence?.[id]
  const missing = missingConfigs.filter((item) => item.plugin === id).map((item) => item.field)
  const complete =
    publicFields.every((field) => textOf(field).trim()) &&
    keys.every((key) => presence?.[key.key]?.exists || textOf(key.key).trim())

  const [solved, setSolved] = useState(false)
  const problem = solved ? null : refused

  // Decided once per visit: folding while the person types the last field would take it away.
  const [folded, setFolded] = useState(complete && !problem)
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const boxRef = useRef<HTMLElement>(null)

  const asked = fieldFocus?.plugin === id ? fieldFocus : null
  useEffect(() => {
    if (!asked) return
    setFolded(false)
    setLeft((fields) => new Set(fields).add(asked.field))
    const frame = requestAnimationFrame(() => {
      const field = document.getElementById(fieldId(id, asked.field)) as HTMLInputElement | null
      // A saved key is locked: what can be used there is the button that unlocks it.
      const target = field?.disabled ? document.getElementById(`${fieldId(id, asked.field)}-unlock`) : field
      boxRef.current?.scrollIntoView({ block: "center" })
      target?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [asked, id])

  if (keys.length === 0 && publicFields.length === 0) return null

  if (folded) {
    const users = [...publicFields, ...keys.map((key) => key.key)].map(textOf).filter(Boolean)
    const savedKeys = keys.filter((key) => presence?.[key.key]?.exists && !textOf(key.key)).length
    return (
      <section
        aria-label={t("account")}
        className="flex min-h-[52px] items-center gap-3 rounded-2xl border-2 border-border bg-card py-1 pl-3.5 pr-1"
      >
        <Check aria-hidden className="h-5 w-5 flex-none text-link" strokeWidth={3} />
        <p className="min-w-0 flex-1 truncate text-[15px]">
          {[users.join("/"), savedKeys > 0 && t("keySaved", { count: savedKeys })].filter(Boolean).join(" · ")}
        </p>
        <button
          type="button"
          onClick={() => setFolded(false)}
          className="min-h-11 rounded-xl px-3 text-[14px] font-bold text-link hover:bg-accent"
        >
          {t("accountEdit")}
        </button>
      </section>
    )
  }

  return (
    <section
      ref={boxRef}
      aria-label={t("account")}
      className={cn(
        "rounded-2xl border-2 bg-card p-4",
        missing.length > 0 || problem ? "border-foreground" : "border-border"
      )}
    >
      <h3 className="flex flex-wrap items-center gap-2 text-[15px] font-extrabold">
        {t("accountOn", { plugin: pluginName(id) })}
        {missing.length > 0 && (
          <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[13px] font-bold text-[#14142b]">
            {t("accountMissing")}
          </span>
        )}
      </h3>
      {problem && (
        <p role="alert" className="mt-2 rounded-xl bg-destructive/10 px-3 py-2 text-[14px] font-bold text-destructive">
          {problem}
        </p>
      )}
      <div className="mt-3 space-y-4">
        {publicFields.map((field) => {
          const value = textOf(field)
          const isMissing = !value.trim() && (left.has(field) || missing.includes(field))
          const label = fieldLabel(id, field)
          const meta = describeField(plugin, field, translate)
          return (
            <div key={field} className="space-y-1.5">
              <span className="flex items-center gap-1.5">
                <Label htmlFor={fieldId(id, field)} className="text-[14px] font-bold">
                  {label}
                </Label>
                {meta.tooltip && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger
                        type="button"
                        aria-label={tSecrets("help", { field: label })}
                        className="rounded-full"
                      >
                        <HelpCircle className="h-4 w-4 text-muted-foreground" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        {meta.tooltip}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
                {meta.helpUrl && (
                  <a
                    href={meta.helpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded text-link"
                    aria-label={tSecrets("help", { field: label })}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </span>
              <Input
                id={fieldId(id, field)}
                type={/token|key/i.test(field) ? "password" : "text"}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className={cn(isMissing && "border-foreground bg-amber-50 dark:bg-amber-400/10")}
                placeholder={
                  meta.placeholder ??
                  (field === "username" ? tPlugins("usernamePlaceholder") : tPlugins("fieldPlaceholder", { field }))
                }
                value={value}
                onChange={(event) => onSetPluginRequiredField(id, field, event.target.value)}
                onBlur={() => setLeft((fields) => new Set(fields).add(field))}
                aria-required
                aria-invalid={isMissing || undefined}
                aria-describedby={`${fieldId(id, field)}-note`}
              />
              <p
                id={`${fieldId(id, field)}-note`}
                className="text-[13px] leading-snug text-muted-foreground empty:hidden"
              >
                {isMissing ? <span className="font-bold text-foreground">{t("fieldNeeded")}</span> : meta.description}
              </p>
            </div>
          )
        })}

        {keys.map((key) => {
          const name = `${id}.${key.key}`
          const saved = presence?.[key.key]
          const text = (part: "label" | "description" | "placeholder") => {
            const own = key[part]
            const i18nKey = key.i18nKey?.[part]
            return own && i18nKey ? translate(i18nKey.replace(/^plugins\./, ""), own) : own
          }
          // The card's own value for a key it carries too: Last.fm's username.
          const value = typedKeys[name] ?? textOf(key.key)
          const isMissing = missing.includes(key.key)
          return (
            <div key={key.key} className="space-y-1.5">
              <SecretInput
                id={fieldId(id, key.key)}
                label={text("label") ?? key.label}
                realValue={value}
                exists={saved?.exists ?? false}
                updatedAt={saved?.updatedAt}
                onChange={(next) => onEssentialConfigChange(id, key.key, next)}
                onSave={async () => {
                  if (value.trim() && (await onEssentialConfigSave(id, key.key, value))) setSolved(true)
                }}
                onUnlock={() => onUnlockConfig(id, key.key)}
                unlocked={unlockedConfigs.has(name)}
                saving={savingConfigs.has(name)}
                saved={savedConfigs.has(name)}
                isMissing={isMissing}
                helpUrl={key.helpUrl}
                placeholder={text("placeholder")}
                type={key.type === "password" ? "password" : "text"}
              />
              {text("description") && (
                <p className="text-[13px] leading-snug text-muted-foreground">{text("description")}</p>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** The same field declared as a section option carries its own text, under that option's i18nKey. */
function describeField(
  plugin: PluginMetadata,
  field: string,
  translate: (key: string, fallback: string) => string
): { placeholder?: string; description?: string; tooltip?: string; helpUrl?: string } {
  const option = plugin.sections
    .flatMap((section) => (section.configOptions ?? []) as unknown as (SectionConfigOption & { helpUrl?: string })[])
    .find((item) => item.key === field)
  if (!option) return {}
  const keys = option.i18nKey as Record<string, string> | undefined
  const text = (part: "placeholder" | "description" | "tooltip") => {
    const own = (option as unknown as Record<string, string | undefined>)[part]
    return own && keys?.[part] ? translate(keys[part].replace(/^plugins\./, ""), own) : own
  }
  return {
    placeholder: text("placeholder"),
    description: text("description"),
    tooltip: text("tooltip"),
    helpUrl: option.helpUrl,
  }
}
