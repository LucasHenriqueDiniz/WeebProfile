"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { getSectionPreview } from "@/lib/config/section-previews"
import { cn } from "@/lib/utils"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginI18n } from "@/lib/plugins/i18n-helper"
import { useState } from "react"
import { RepositoryTokenField } from "./RepositoryTokenField"
import { SectionConfigDialog } from "./SectionConfigDialog"

// Rótulos de select vêm com uma explicação entre parênteses (bom no dropdown do
// drawer, longo demais pra um chip) - corta na primeira "(" pra caber.
function shortLabel(label: string): string {
  const parenIndex = label.indexOf(" (")
  return parenIndex === -1 ? label : label.slice(0, parenIndex)
}

interface ConfigOption {
  key: string
  label: string
  type: "number" | "boolean" | "string" | "select" | "array" | "object-array" | "image"
  defaultValue?: unknown
  options?: { value: string; label: string }[]
  i18nKey?: { label?: string; options?: Record<string, string> }
}

// metadata.ts keys carry a "plugins." prefix that usePluginI18n already scopes to.
const pluginKey = (key: string) => key.replace(/^plugins\./, "")

// Resumo compacto do que está configurado nesta seção - mostrado no lugar do preview
// estático quando o item está selecionado, já que o preview genérico não reflete a
// variante/opções escolhidas de verdade.
function ConfigSummary({
  configOptions,
  sectionConfig,
}: {
  configOptions: ConfigOption[]
  sectionConfig: Record<string, any>
}) {
  const t = useTranslations("wizard.repository")
  const { tWithFallback } = usePluginI18n()
  const chips = configOptions
    .map((option) => {
      const value = sectionConfig[option.key] ?? option.defaultValue
      if (value === undefined || value === null || value === "") return null

      let display: string
      if (option.type === "boolean") display = value ? t("on") : t("off")
      else if (option.type === "select") {
        const choice = option.options?.find((o) => o.value === value)
        const choiceKey = choice && option.i18nKey?.options?.[choice.value]
        const choiceLabel = choice && choiceKey ? tWithFallback(pluginKey(choiceKey), choice.label) : choice?.label
        display = shortLabel(choiceLabel ?? String(value))
      } else display = String(value)

      const label = option.i18nKey?.label ? tWithFallback(pluginKey(option.i18nKey.label), option.label) : option.label
      return { key: option.key, label, display }
    })
    .filter((c): c is { key: string; label: string; display: string } => c !== null)

  if (chips.length === 0) {
    return <p className="text-xs text-muted-foreground">{t("defaults")}</p>
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1 rounded-full border-2 border-foreground/30 px-2 py-0.5 text-[11px]"
        >
          <span className="text-muted-foreground">{chip.label}:</span>
          <span className="font-medium text-foreground">{chip.display}</span>
        </span>
      ))}
    </div>
  )
}

/**
 * Parses "owner/repo" or a full GitHub URL into { owner, repo }.
 * Mirrors normalizeGithubRepoTarget in weeb-plugins/src/plugins/github_repo/services/fetchGithubRepo.ts.
 */
function parseRepoInput(value: string): { owner: string; repo: string } | null {
  const trimmed = value.trim()
  if (!trimmed) return null

  if (!trimmed.includes("://")) {
    const parts = trimmed.split("/").filter(Boolean)
    if (parts.length >= 2 && parts[0] && parts[1]) return { owner: parts[0], repo: parts[1] }
    return null
  }

  try {
    const url = new URL(trimmed)
    if (url.hostname === "github.com" || url.hostname === "www.github.com") {
      const pathParts = url.pathname.split("/").filter(Boolean)
      if (pathParts.length >= 2 && pathParts[0] && pathParts[1]) return { owner: pathParts[0], repo: pathParts[1] }
    }
  } catch {
    // invalid URL, fall through
  }
  return null
}

// Painel de config do Repository - diferente do Profile, aqui não é uma pilha de
// seções que se ligam junto: o repositório é sempre UM item só (Banner OU Stats OU
// Star Graph OU Technologies OU Topics OU Overview). A lista abaixo é uma escolha
// única (como um radio) em vez de checkboxes multi-seleção.
export function RepositoryConfigPanel() {
  const { owner, repo, style, sections, sectionConfigs, setOwnerRepo, selectSection, setSectionConfig } =
    useRepositoryWizardStore()
  const [rawInput, setRawInput] = useState(owner && repo ? `${owner}/${repo}` : "")
  const [error, setError] = useState<string | null>(null)
  const t = useTranslations("wizard.repository")
  const { tWithFallback } = usePluginI18n()

  const metadata = PLUGINS_METADATA.github_repo
  const activeSectionId = sections[0]

  const handleInputChange = (value: string) => {
    setRawInput(value)
    if (!value.trim()) {
      setOwnerRepo("", "")
      setError(null)
      return
    }
    const parsed = parseRepoInput(value)
    if (parsed) {
      setOwnerRepo(parsed.owner, parsed.repo)
      setError(null)
    } else {
      setOwnerRepo("", "")
      setError(t("invalid"))
    }
  }

  return (
    <div className="p-4 space-y-6">
      <div className="space-y-2">
        <Label htmlFor="repo-input" className="text-sm font-semibold text-foreground">
          {t("label")}
        </Label>
        <Input
          id="repo-input"
          value={rawInput}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={t("placeholder")}
          className="font-mono text-sm"
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <RepositoryTokenField />

      <div className="space-y-2.5">
        <Label className="text-sm font-semibold text-foreground">{t("template")}</Label>
        <p className="text-xs text-muted-foreground">{t("templateHint")}</p>
        <div className="grid grid-cols-1 gap-3">
          {metadata.sections.map((section) => {
            const isSelected = activeSectionId === section.id
            const hasConfigs = section.configOptions && section.configOptions.length > 0
            const previewImage = getSectionPreview("github_repo", section.id, style)
            const name = section.i18nKey?.name
              ? tWithFallback(pluginKey(section.i18nKey.name), section.name)
              : section.name
            const description =
              section.description && section.i18nKey?.description
                ? tWithFallback(pluginKey(section.i18nKey.description), section.description)
                : section.description

            return (
              // O controle acessivel desta linha e o input sr-only aninhado, que ja recebe
              // foco e responde a teclado; este onClick apenas estende a area de clique do
              // mouse para a linha inteira. Duplicar o handler no div criaria um segundo
              // ponto de tabulacao para a mesma acao.
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
              <div
                key={section.id}
                onClick={() => selectSection(section.id)}
                className={cn(
                  "flex cursor-pointer flex-col gap-2.5 rounded-xl border-2 p-3 transition-all",
                  // O controle acessivel e o radio sr-only aninhado. Sem isto, quem navega
                  // por teclado foca um input invisivel e nada muda na tela.
                  "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
                  isSelected
                    ? "border-foreground bg-card text-foreground shadow-[4px_4px_0_0_hsl(var(--primary))]"
                    : "border-foreground/20 bg-card text-muted-foreground hover:border-foreground/60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2",
                        isSelected ? "border-foreground" : "border-foreground/40"
                      )}
                      aria-hidden="true"
                    >
                      {isSelected && <span className="h-2 w-2 rounded-full bg-foreground" />}
                    </span>
                    <input
                      type="radio"
                      name="repository-template"
                      className="sr-only"
                      checked={isSelected}
                      onChange={() => selectSection(section.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={t("select", { name })}
                    />
                    <span className="text-sm font-medium truncate">{name}</span>
                  </div>
                  {hasConfigs && isSelected && (
                    // Fronteira de propagacao, nao um controle: impede que cliques nos filhos
                    // subam ate a linha. Nao ha acao propria para expor ao teclado.
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
                    <div onClick={(e) => e.stopPropagation()} className="flex-shrink-0">
                      <SectionConfigDialog
                        plugin="github_repo"
                        section={section}
                        sectionConfig={sectionConfigs[section.id] || {}}
                        onConfigChange={(config) => setSectionConfig(section.id, config)}
                      />
                    </div>
                  )}
                </div>
                {description && <p className="text-xs text-muted-foreground line-clamp-2">{description}</p>}
                {isSelected && hasConfigs ? (
                  <ConfigSummary
                    configOptions={section.configOptions}
                    sectionConfig={sectionConfigs[section.id] || {}}
                  />
                ) : (
                  previewImage && (
                    <button
                      type="button"
                      className="rounded-md overflow-hidden border border-border bg-background aspect-video w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      onClick={(e) => {
                        e.stopPropagation()
                        selectSection(section.id)
                      }}
                    >
                      <img
                        src={previewImage}
                        alt={t("previewAlt", { name })}
                        className="w-full h-full object-contain pointer-events-none"
                        draggable={false}
                      />
                    </button>
                  )
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
