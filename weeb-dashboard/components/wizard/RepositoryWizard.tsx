"use client"

import { useEffect, useState } from "react"
import type { WizardTab } from "@/hooks/useWizardUIState"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginText } from "@/lib/plugins/use-plugin-text"
import { shareRepositoryDraft } from "@/lib/preview/repository-draft"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { REPOSITORY_FIELD, RepositoryConfigPanel } from "./RepositoryConfigPanel"
import { RepositoryLivePreview } from "./RepositoryLivePreview"
import { REPOSITORY_TOKEN_FIELD } from "./RepositoryTokenField"
import { Stage } from "./Stage"
import { StyleConfiguration } from "./StyleConfiguration"
import { useRepositoryWizardController } from "./useRepositoryWizardController"
import { Scroll, WizardShell } from "./WizardShell"

interface RepositoryWizardProps {
  isEditMode?: boolean
  editSvgId?: string
  /** Why GitHub refused the token saved, when the card stopped over it: the editor opens on it. */
  tokenProblem?: string
}

/** The editor of a repository card: one repository, one of its designs. */
export function RepositoryWizard({ isEditMode = false, editSvgId, tokenProblem }: RepositoryWizardProps = {}) {
  const t = useTranslations("wizard.repository")
  const { pluginName } = usePluginText()
  const [activeTab, setActiveTab] = useState<WizardTab>("plugins")
  const ctrl = useRepositoryWizardController({ isEditMode, editSvgId })
  const store = useRepositoryWizardStore()
  const { owner, repo, sections, style, size } = store
  const missing = [
    ...(ctrl.hasContent ? [] : [{ plugin: "github_repo", field: "repository", label: t("label"), title: t("label") }]),
    ...ctrl.footerProps.missingConfigs,
  ]

  const goTo = (field: string) => {
    setActiveTab("plugins")
    requestAnimationFrame(() => {
      const id = field === "repository" ? REPOSITORY_FIELD : REPOSITORY_TOKEN_FIELD
      // A saved token is locked: what can be used there is the button that unlocks it.
      const input = document.getElementById(`${id}-unlock`) ?? document.getElementById(id)
      input?.scrollIntoView({ block: "center" })
      input?.focus({ preventScroll: true })
    })
  }

  useEffect(() => {
    if (tokenProblem) goTo("pat")
    // Once, when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Its page on GitHub opens in another tab, and follows what is changed here.
  useEffect(shareRepositoryDraft, [])

  return (
    <WizardShell
      kind="repository"
      title={owner && repo ? `${owner}/${repo}` : pluginName("github_repo")}
      isEditMode={isEditMode}
      onCard={sections.length}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      contentLabel={pluginName("github_repo")}
      content={
        <Scroll>
          <RepositoryConfigPanel tokenProblem={tokenProblem} />
        </Scroll>
      }
      style={
        <StyleConfiguration
          style={style}
          size={size}
          theme={store.theme}
          hideTerminalEmojis={store.hideTerminalEmojis}
          hideTerminalHeader={store.hideTerminalHeader}
          fontFamily={store.fontFamily}
          terminalHeaderText={store.terminalHeaderText}
          customCss={store.customCss}
          customThemeColors={store.customThemeColors}
          colorMode={store.colorMode}
          setStyle={store.setStyle}
          setSize={store.setSize}
          setTheme={store.setTheme}
          setHideTerminalEmojis={store.setHideTerminalEmojis}
          setHideTerminalHeader={store.setHideTerminalHeader}
          setFontFamily={store.setFontFamily}
          setColorMode={store.setColorMode}
          setTerminalHeaderText={store.setTerminalHeaderText}
          setCustomCss={store.setCustomCss}
          setCustomThemeColor={store.setCustomThemeColor}
          resetCustomThemeColors={store.resetCustomThemeColors}
        />
      }
      stage={(className) => (
        // The sample repository shows before one is typed, so the design can be picked first.
        <Stage
          className={className}
          size={size}
          sections={sections.map((section) => ({ plugin: "github_repo", section }))}
        >
          {(page) => <RepositoryLivePreview page={page} />}
        </Stage>
      )}
      missing={missing}
      onGoToMissing={({ field }) => goTo(field)}
      isSaving={ctrl.footerProps.isSaving}
      onSave={ctrl.footerProps.onFinish}
    />
  )
}
