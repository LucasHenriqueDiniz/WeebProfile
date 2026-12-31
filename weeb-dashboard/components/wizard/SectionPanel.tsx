"use client"

import { Check, Plus, Trash2 } from "lucide-react"
import { CUSTOM_SECTION } from "@weeb/weeb-plugins/custom"
import { BUTTON_PRIMARY_SM, BUTTON_SECONDARY_SM } from "@/components/landing/sticker"
import { alongside, Later } from "@/components/loading/Later"
import { useTranslations } from "@/i18n/use-translations"
import { isComingSoon, SECTION_NOTICES } from "@/lib/plugins/suspended"
import { usePluginText } from "@/lib/plugins/use-plugin-text"
import { BackLink } from "./PluginCard"
import { hasOptions, SectionOptionsForm } from "./SectionOptionsForm"
import type { PluginWorkspace } from "./usePluginWorkspace"
import { WizardNotice } from "./WizardNotice"

// It needs the plugins' code, which the editor does not wait for.
const PluginDrawing = alongside(import("./custom/PluginDrawing").then((module) => module.PluginDrawing))

/** What one section on the card lets the person change, with the way back to its plugin. */
export function SectionPanel({
  workspace,
  plugin,
  section,
}: {
  workspace: PluginWorkspace
  plugin: string
  section: string
}) {
  const t = useTranslations("wizard.editor")
  const tNotice = useTranslations("pluginStatus.notices")
  const { pluginName, sectionName, sectionDescription } = usePluginText()
  const { plugins, toggleSection, setSectionConfig, view } = workspace
  const state = plugins[plugin]
  const onCard = !!state?.enabled && !!state.sections?.includes(section)
  const notice = SECTION_NOTICES[plugin]?.[section]

  return (
    <div>
      <BackLink onClick={() => view.open(plugin)}>{pluginName(plugin)}</BackLink>
      <div className="max-w-[640px] space-y-5 p-4 lg:p-5">
        <header>
          <h2 tabIndex={-1} className="font-display text-2xl leading-tight outline-none">
            {sectionName(plugin, section)}
          </h2>
          <p className="mt-1 text-[15px] leading-snug text-muted-foreground">{sectionDescription(plugin, section)}</p>
        </header>
        {notice && <WizardNotice title={tNotice(`${notice}.title`)}>{tNotice(`${notice}.text`)}</WizardNotice>}
        {section === CUSTOM_SECTION ? (
          <Later key={plugin} waiting={<div className="h-[420px] animate-pulse rounded-2xl bg-muted" />}>
            <PluginDrawing workspace={workspace} plugin={plugin} />
          </Later>
        ) : hasOptions(plugin, section) ? (
          <SectionOptionsForm
            card={workspace.card}
            key={`${plugin}/${section}`}
            plugin={plugin}
            section={section}
            sectionConfig={state?.sectionConfigs?.[section] ?? {}}
            onConfigChange={(config) => setSectionConfig(plugin, section, config)}
          />
        ) : (
          <p className="text-[15px] text-muted-foreground">{t("noOptions")}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t-2 border-border pt-4">
          {onCard ? (
            <>
              <button type="button" onClick={() => view.open(plugin)} className={BUTTON_SECONDARY_SM}>
                <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                {t("done")}
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleSection(plugin, section)
                  view.open(plugin)
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-[15px] font-bold text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
                {t("removeFromCard")}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => toggleSection(plugin, section)}
              disabled={isComingSoon(plugin)}
              className={BUTTON_PRIMARY_SM}
            >
              <Plus className="h-4 w-4" strokeWidth={3} aria-hidden />
              {t("addToCard")}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
