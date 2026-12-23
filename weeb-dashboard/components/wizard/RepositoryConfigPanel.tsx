"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useTranslations } from "@/i18n/use-translations"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { RepositoryTokenField } from "./RepositoryTokenField"
import { hasOptions, SectionOptionsForm } from "./SectionOptionsForm"
import { STICKER_GRID } from "./SectionSticker"

/** The input's id, for whoever leads to it. */
export const REPOSITORY_FIELD = "repo-input"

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

/**
 * What a repository card needs: the repository, the token GitHub asks for, and one of the
 * designs. It is one item, so the designs are a choice and not a list to turn on.
 */
export function RepositoryConfigPanel({ tokenProblem }: { tokenProblem?: string }) {
  const { owner, repo, style, sections, sectionConfigs, setOwnerRepo, selectSection, setSectionConfig } =
    useRepositoryWizardStore()
  const [rawInput, setRawInput] = useState(owner && repo ? `${owner}/${repo}` : "")
  const [error, setError] = useState<string | null>(null)
  const t = useTranslations("wizard.repository")
  const { sectionName, sectionDescription } = usePluginText()
  const active = sections[0]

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
    <div className="space-y-6 p-4 lg:p-5">
      <div className="space-y-1.5">
        <Label htmlFor={REPOSITORY_FIELD} className="text-[15px] font-extrabold">
          {t("label")}
        </Label>
        <Input
          id={REPOSITORY_FIELD}
          value={rawInput}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={t("placeholder")}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={!!error || undefined}
          aria-describedby="repo-input-error"
          className="font-mono"
        />
        <p id="repo-input-error" role="status" className="text-[14px] font-bold text-destructive empty:hidden">
          {error}
        </p>
      </div>

      <RepositoryTokenField problem={tokenProblem} />

      <fieldset>
        <legend className="text-[15px] font-extrabold">{t("template")}</legend>
        <p className="mb-3 mt-0.5 text-[14px] text-muted-foreground">{t("templateHint")}</p>
        <div className={STICKER_GRID}>
          {PLUGINS_METADATA.github_repo.sections.map((section) => {
            const selected = active === section.id
            const sizes = SECTION_PREVIEWS.github_repo?.[section.id]
            const shown = sizes?.[style] ? style : "default"
            const size = sizes?.[shown]
            const name = sectionName("github_repo", section.id)
            return (
              <label
                key={section.id}
                className={cn(
                  "relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 bg-card has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-link",
                  selected ? "border-foreground shadow-ledge-sm" : "border-border hover:border-foreground"
                )}
              >
                <input
                  type="radio"
                  name="repository-template"
                  className="sr-only"
                  checked={selected}
                  onChange={() => selectSection(section.id)}
                  aria-label={t("select", { name })}
                />
                <span
                  className={cn(
                    "relative block h-[116px] overflow-hidden border-b-2 bg-cat-repository p-2",
                    selected ? "border-foreground" : "border-border"
                  )}
                >
                  {size && (
                    <span className="block h-full overflow-hidden rounded-lg bg-paper">
                      <img
                        src={`/previews/github_repo/${shown}/${section.id}.svg`}
                        alt=""
                        width={size[0]}
                        height={size[1]}
                        draggable={false}
                        className="block h-auto w-full"
                      />
                    </span>
                  )}
                  {selected && (
                    <span
                      aria-hidden
                      className="stick absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-foreground bg-cyan-400 text-[#14142b]"
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span className="block px-3 py-2.5">
                  <span className="block text-[15px] font-extrabold leading-tight">{name}</span>
                  <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted-foreground">
                    {sectionDescription("github_repo", section.id)}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {active && hasOptions("github_repo", active) && (
        <section className="border-t-2 border-border pt-5">
          <h3 className="mb-4 text-[15px] font-extrabold">
            {t("options", { name: sectionName("github_repo", active) })}
          </h3>
          <SectionOptionsForm
            key={active}
            plugin="github_repo"
            section={active}
            sectionConfig={sectionConfigs[active] ?? {}}
            onConfigChange={(config) => setSectionConfig(active, config)}
          />
        </section>
      )}
    </div>
  )
}
