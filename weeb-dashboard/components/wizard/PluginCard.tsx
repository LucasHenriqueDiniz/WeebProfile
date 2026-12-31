"use client"

import type { ReactNode } from "react"
import { ChevronLeft, Trash2 } from "lucide-react"
import { CUSTOM_SECTION } from "@weeb/weeb-plugins/custom"
import { BUTTON_SECONDARY_SM, CHIP, TILE } from "@/components/landing/sticker"
import { SuspendedReason } from "@/components/plugins/SuspendedBadge"
import { useTranslations } from "@/i18n/use-translations"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { getPluginIcon } from "@/lib/plugin-icons"
import { isComingSoon, SECTION_NOTICES } from "@/lib/plugins/suspended"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { PluginAccount, type PluginAccountProps } from "./PluginAccount"
import { hasOptions } from "./SectionOptionsForm"
import { SectionSticker, STICKER_GRID } from "./SectionSticker"
import { WizardNotice } from "./WizardNotice"

interface PluginCardProps extends Omit<PluginAccountProps, "plugin"> {
  plugin: string
  style: "default" | "terminal"
  onToggleSection: (plugin: string, section: string) => void
  onSetSections: (plugin: string, sections: string[]) => void
  /** Opens the options of a section. */
  onOpenSection: (section: string) => void
  onBack: () => void
}

/** The way back to the level above, at the top of a plugin's page and of a section's. */
export function BackLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="sticky top-0 z-10 flex min-h-12 w-full items-center gap-1 border-b-2 border-border bg-background px-3 text-left text-[15px] font-bold text-foreground hover:bg-accent lg:px-4"
    >
      <ChevronLeft className="h-5 w-5" aria-hidden />
      {children}
    </button>
  )
}

/** The person's own drawing is the first of the stickers; the metadata keeps it last. */
const customFirst = <Section extends { id: string }>(sections: readonly Section[]) =>
  [...sections].sort((a, b) => Number(b.id === CUSTOM_SECTION) - Number(a.id === CUSTOM_SECTION))

/** One plugin's page in the editor: whose data it shows and which of its sections go on the card. */
export function PluginCard({
  plugin,
  style,
  onToggleSection,
  onSetSections,
  onOpenSection,
  onBack,
  ...account
}: PluginCardProps) {
  const t = useTranslations("wizard.editor")
  const tNotice = useTranslations("pluginStatus.notices")
  const { pluginName, pluginDescription } = usePluginText()
  const meta = pluginMeta(plugin)
  if (!meta) return null

  const Icon = getPluginIcon(plugin)
  const onCard = account.state.enabled ? (account.state.sections ?? []) : []
  const everySection = meta.sections.map((section) => section.id)
  const all = everySection.every((section) => onCard.includes(section))
  const name = pluginName(plugin)
  const soon = isComingSoon(plugin)

  return (
    <div>
      <BackLink onClick={onBack}>{t("backToAll")}</BackLink>
      <div className="space-y-5 p-4 lg:p-5">
        <header className="flex items-start gap-3">
          <span className={cn(TILE, "h-12 w-12", CATEGORY_STYLE[meta.category].sticker)}>
            {Icon ? <Icon className="h-6 w-6" /> : null}
          </span>
          <div className="min-w-0 flex-1">
            <h2 tabIndex={-1} className="font-display text-2xl leading-tight outline-none">
              {name}
            </h2>
            <p className="mt-0.5 text-[15px] leading-snug text-muted-foreground">{pluginDescription(plugin)}</p>
            <SuspendedReason pluginId={plugin} className="mt-1 text-[14px]" />
          </div>
        </header>

        {!soon && <PluginAccount key={plugin} plugin={meta} {...account} />}

        <section>
          <div className="mb-2.5 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[15px] font-extrabold">
              {t("sectionsTitle")}
              <span className={cn(CHIP, onCard.length > 0 && "bg-cyan-300 text-[#14142b]")}>
                {t("onCardOf", { count: onCard.length, total: everySection.length })}
              </span>
            </h3>
            {everySection.length > 1 && !soon && (
              <button
                type="button"
                onClick={() =>
                  onSetSections(plugin, all ? [] : [...onCard, ...everySection.filter((id) => !onCard.includes(id))])
                }
                className="min-h-11 rounded-xl px-3 text-[14px] font-bold text-link hover:bg-accent"
              >
                {all ? t("removeAll") : t("addAll")}
              </button>
            )}
          </div>
          <ul className={STICKER_GRID}>
            {customFirst(meta.sections).flatMap((section) => {
              const notice = SECTION_NOTICES[plugin]?.[section.id]
              return [
                notice && (
                  <li key={`${section.id}-notice`} className="col-span-full">
                    <WizardNotice title={tNotice(`${notice}.title`)}>{tNotice(`${notice}.text`)}</WizardNotice>
                  </li>
                ),
                <SectionSticker
                  key={section.id}
                  plugin={plugin}
                  section={section.id}
                  style={style}
                  onCard={onCard.includes(section.id)}
                  onToggle={() => {
                    onToggleSection(plugin, section.id)
                    // A drawing is chosen as it is added
                    if (section.id === CUSTOM_SECTION && !onCard.includes(section.id)) onOpenSection(section.id)
                  }}
                  onAdjust={hasOptions(plugin, section.id) ? () => onOpenSection(section.id) : undefined}
                />,
              ]
            })}
          </ul>
        </section>

        {onCard.length > 0 && (
          <button type="button" onClick={() => onSetSections(plugin, [])} className={BUTTON_SECONDARY_SM}>
            <Trash2 className="h-4 w-4" aria-hidden />
            {t("removePlugin", { plugin: name })}
          </button>
        )}
      </div>
    </div>
  )
}
