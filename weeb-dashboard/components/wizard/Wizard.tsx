"use client"

import { useEffect, useState } from "react"
import { CUSTOM_SECTION } from "@weeb/weeb-plugins/custom"
import { normalizeUrl } from "@weeb/weeb-plugins/plugins/websites/items"
import { useCardTitle } from "@/lib/plugins/card-title"
import { useTranslations } from "@/i18n/use-translations"
import { usePersonValues } from "@/stores/drawing-values-store"
import { selectPluginsWithSections } from "@/stores/wizard-selectors"
import { useWizardStore } from "@/stores/wizard-store"
import { CardOutline } from "./CardOutline"
import { Catalog } from "./Catalog"
import { LivePreview } from "./LivePreview"
import { PluginCard } from "./PluginCard"
import { SectionPanel } from "./SectionPanel"
import { hasOptions } from "./SectionOptionsForm"
import { Stage } from "./Stage"
import { StyleConfiguration } from "./StyleConfiguration"
import { drawnSites, useCardDrawingValues } from "./useCardDrawingValues"
import { UnlockKeyDialog } from "./UnlockKeyDialog"
import { usePluginWorkspace } from "./usePluginWorkspace"
import { useWizardController } from "./useWizardController"
import { Scroll, WizardShell } from "./WizardShell"

/** The plugin the editor opens on, and the field in it that needs the person. */
export interface OpenAt {
  plugin: string
  field?: string
  /** Why the platform refused what is saved in that field. */
  problem?: string
}

interface WizardProps {
  isEditMode?: boolean
  editSvgId?: string
  openAt?: OpenAt
}

/** The editor of a profile card. */
export function Wizard({ isEditMode = false, editSvgId, openAt }: WizardProps = {}) {
  const t = useTranslations("wizard.editor")
  const tShell = useTranslations("wizard.shell")
  const ctrl = useWizardController({ isEditMode, editSvgId })
  const workspace = usePluginWorkspace({ card: editSvgId })
  const { listPlugins } = useCardTitle()
  const store = useWizardStore()
  const { view, goToField } = workspace
  const { plugins, pluginsOrder, style, size, animations } = store

  const onCard = selectPluginsWithSections({ plugins, pluginsOrder })
  useCardDrawingValues(onCard)
  const sections = onCard.flatMap((plugin) => plugins[plugin]!.sections.map((section) => ({ plugin, section })))
  // Only a drawing is drawn with the person's data here
  const person = usePersonValues()
  const sites = !!drawnSites(plugins.websites)?.some((site) => normalizeUrl(site.url))
  const yours = sections.every(
    ({ plugin, section }) => (section === CUSTOM_SECTION && person[plugin]) || (plugin === "websites" && sites)
  )
  const { selectedPlugin, selectedSection } = view
  // Over once another key is saved, for the plugin's page opened again too.
  const [refusal, setRefusal] = useState(openAt?.problem)

  useEffect(() => {
    if (!openAt) return
    if (openAt.field) goToField(openAt.plugin, openAt.field)
    else view.open(openAt.plugin)
    // Once: from then on the person decides what is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const backToCatalog = () => {
    view.open(null)
    // Where they left the list, for whoever is on the keyboard.
    if (selectedPlugin) requestAnimationFrame(() => document.getElementById(`catalog-${selectedPlugin}`)?.focus())
  }

  return (
    <>
      <WizardShell
        kind="profile"
        title={onCard.length > 0 ? listPlugins(onCard) : tShell("newSvg")}
        isEditMode={isEditMode}
        onCard={sections.length}
        outline={(compact) => <CardOutline workspace={workspace} compact={compact} />}
        activeTab={view.activeTab}
        // A second press on the catalogue's tab goes back to its start, from a plugin's page.
        onTabChange={(tab) =>
          tab === "plugins" && view.activeTab === "plugins" ? view.open(null) : view.setActiveTab(tab)
        }
        contentLabel={t("tabs.add")}
        content={
          <>
            <Scroll hidden={!!selectedPlugin}>
              <Catalog workspace={workspace} />
            </Scroll>
            {selectedPlugin && plugins[selectedPlugin] && (
              <Scroll
                key={selectedPlugin}
                hidden={!!selectedSection}
                focusOnOpen={workspace.fieldFocus?.plugin !== selectedPlugin}
              >
                <PluginCard
                  plugin={selectedPlugin}
                  state={plugins[selectedPlugin]!}
                  style={style}
                  unlockedConfigs={workspace.unlockedConfigs}
                  savingConfigs={workspace.savingConfigs}
                  savedConfigs={workspace.savedConfigs}
                  typedKeys={workspace.typedKeys}
                  secretsPresence={workspace.secretsPresence}
                  missingConfigs={workspace.missingConfigs}
                  fieldFocus={workspace.fieldFocus}
                  problem={openAt?.plugin === selectedPlugin ? refusal : undefined}
                  onEssentialConfigChange={workspace.handleEssentialConfigChange}
                  onEssentialConfigSave={async (plugin, key, value) => {
                    const saved = await workspace.handleEssentialConfigSave(plugin, key, value)
                    if (saved && plugin === openAt?.plugin) setRefusal(undefined)
                    return saved
                  }}
                  onUnlockConfig={workspace.handleUnlockConfig}
                  onSetPluginRequiredField={workspace.setPluginRequiredField}
                  onToggleSection={workspace.toggleSection}
                  onSetSections={workspace.setSections}
                  onOpenSection={(section) => view.open(selectedPlugin, section)}
                  onBack={backToCatalog}
                />
              </Scroll>
            )}
            {selectedPlugin && selectedSection && (
              <Scroll key={`${selectedPlugin}/${selectedSection}`} focusOnOpen>
                <SectionPanel workspace={workspace} plugin={selectedPlugin} section={selectedSection} />
              </Scroll>
            )}
          </>
        }
        style={
          <StyleConfiguration
            style={style}
            size={size}
            theme={store.theme ?? "default"}
            hideTerminalEmojis={store.hideTerminalEmojis}
            hideTerminalHeader={store.hideTerminalHeader}
            fontFamily={store.fontFamily}
            terminalHeaderText={store.terminalHeaderText}
            animations={animations}
            setAnimations={store.setAnimations}
            onReplayAnimations={store.replayAnimations}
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
          <Stage
            className={className}
            size={size}
            sections={sections}
            yours={yours}
            current={selectedPlugin && selectedSection ? { plugin: selectedPlugin, section: selectedSection } : null}
            onPick={({ plugin, section }) => view.open(plugin, hasOptions(plugin, section) ? section : null)}
          >
            {(page) => <LivePreview page={page} />}
          </Stage>
        )}
        missing={workspace.missingConfigs}
        onGoToMissing={({ plugin, field }) => goToField(plugin, field)}
        isSaving={ctrl.footerProps.isSaving}
        onSave={ctrl.footerProps.onFinish}
      />
      <UnlockKeyDialog
        unlockDialog={workspace.unlockDialog}
        setUnlockDialog={workspace.setUnlockDialog}
        confirmUnlock={workspace.confirmUnlock}
      />
    </>
  )
}
