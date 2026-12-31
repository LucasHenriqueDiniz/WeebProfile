"use client"

import { memo } from "react"
import { Check, Clock, Plus, SlidersHorizontal } from "lucide-react"
import { SuspendedBadge } from "@/components/plugins/SuspendedBadge"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { isComingSoon } from "@/lib/plugins/suspended"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"

interface SectionStickerProps {
  plugin: string
  section: string
  style: "default" | "terminal"
  onCard: boolean
  onToggle: () => void
  /** Opens its options; none for a section with nothing to adjust. */
  onAdjust?: () => void
  /** The plugin's name over the section's, in a list that mixes plugins. */
  showPlugin?: boolean
}

/**
 * A section in the catalogue: its real example, cut at the same height for all so that 23 of
 * them can be compared, its name and what it shows. Pressing it puts it on the card or takes
 * it off; "adjust" opens its options once it is there. One of a plugin that is coming soon can
 * only be looked at, or taken off.
 */
export const SectionSticker = memo(function SectionSticker({
  plugin,
  section,
  style,
  onCard,
  onToggle,
  onAdjust,
  showPlugin,
}: SectionStickerProps) {
  const t = useTranslations("wizard.editor")
  const { pluginName, sectionName, sectionDescription } = usePluginText()
  const sizes = SECTION_PREVIEWS[plugin]?.[section]
  const shown = sizes?.[style] ? style : "default"
  const size = sizes?.[shown]
  const name = sectionName(plugin, section)
  const category = pluginMeta(plugin)?.category
  const locked = isComingSoon(plugin) && !onCard
  const Mark = onCard ? Check : locked ? Clock : Plus

  return (
    <li
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl border-2 bg-card transition-[border-color,box-shadow] duration-150",
        onCard ? "border-foreground shadow-ledge-sm" : "border-border",
        !onCard && (locked ? "border-dashed" : "hover:border-foreground")
      )}
    >
      <button
        type="button"
        aria-pressed={onCard}
        aria-label={t(onCard ? "removeSection" : "addSection", { name })}
        onClick={onToggle}
        disabled={locked}
        className="group flex flex-1 flex-col text-left"
      >
        <span
          className={cn(
            "relative block h-[116px] w-full overflow-hidden border-b-2 p-2",
            onCard ? "border-foreground" : "border-border",
            category && CATEGORY_STYLE[category].page
          )}
        >
          {size && (
            <span className="block h-full overflow-hidden rounded-lg bg-paper">
              <img
                src={`/previews/${plugin}/${shown}/${section}.svg`}
                alt=""
                width={size[0]}
                height={size[1]}
                loading="lazy"
                draggable={false}
                className="block h-auto w-full"
              />
            </span>
          )}
          <span
            aria-hidden
            className={cn(
              "absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-foreground",
              onCard ? "stick bg-cyan-400 text-[#14142b]" : "bg-card text-foreground",
              !onCard && !locked && "group-hover:bg-primary group-hover:text-primary-foreground"
            )}
          >
            <Mark className="h-4 w-4" strokeWidth={3} />
          </span>
        </span>
        <span className="block flex-1 px-3 py-2.5">
          {showPlugin && (
            <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
              {pluginName(plugin)}
              <SuspendedBadge pluginId={plugin} />
            </span>
          )}
          <span className="block text-[15px] font-extrabold leading-tight text-foreground">{name}</span>
          <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted-foreground">
            {sectionDescription(plugin, section)}
          </span>
        </span>
      </button>
      {onCard && onAdjust && (
        <button
          type="button"
          onClick={onAdjust}
          aria-label={t("adjustSection", { name })}
          className="flex min-h-11 items-center justify-center gap-1.5 border-t-2 border-border text-[14px] font-bold text-foreground transition-colors hover:bg-accent"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          {t("adjust")}
        </button>
      )}
    </li>
  )
})

/** The grid they sit in: as many columns as fit, from two on a phone. */
export const STICKER_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"
