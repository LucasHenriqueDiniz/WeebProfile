"use client"

import {
  ChevronDown,
  Hash,
  Heading,
  ImageIcon,
  ListChecks,
  ListOrdered,
  PenTool,
  ToggleRight,
  Type,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "@/i18n/use-translations"
import type { OptionView, SectionView } from "@/lib/plugins/catalog"
import { cn } from "@/lib/utils"

const KIND_ICON: Record<OptionView["kind"], LucideIcon> = {
  toggle: ToggleRight,
  number: Hash,
  choice: ListChecks,
  text: Type,
  list: ListOrdered,
  image: ImageIcon,
  drawing: PenTool,
}

/** The right-hand side of a row: what the option takes and where it starts. */
function OptionHint({ option }: { option: OptionView }) {
  const t = useTranslations("landing.pluginsPage.options")
  switch (option.kind) {
    case "toggle":
      return <>{t(option.defaultOn ? "on" : "off")}</>
    case "number": {
      const parts = [
        option.min !== undefined && option.max !== undefined ? t("range", { min: option.min, max: option.max }) : null,
        option.defaultValue !== undefined ? t("default", { value: option.defaultValue }) : null,
      ].filter(Boolean)
      return <>{parts.join(" · ")}</>
    }
    case "text":
      return <>{option.defaultValue ? `“${option.defaultValue}”` : t("text")}</>
    case "list":
      return <>{option.maxItems ? t("upTo", { count: option.maxItems }) : t("list")}</>
    case "image":
      return <>{t("image")}</>
    case "drawing":
      return <>{t("drawing")}</>
    case "choice":
      return null
  }
}

function OptionRow({ option }: { option: OptionView }) {
  const Icon = KIND_ICON[option.kind]
  return (
    <li title={option.description} className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5 py-2">
      <Icon aria-hidden className="h-4 w-4 flex-none translate-y-0.5 text-muted-foreground" />
      <span className="font-bold">{option.label}</span>
      {option.kind === "choice" ? (
        // The values themselves: they say more than "a choice" would.
        <span className="flex w-full flex-wrap gap-1.5 pl-6">
          {option.choices.map((choice) => (
            <span
              key={choice.value}
              className={cn(
                "rounded-lg px-2 py-0.5 text-[13px]",
                choice.value === option.defaultValue ? "bg-foreground font-bold text-background" : "bg-muted"
              )}
            >
              {choice.label}
            </span>
          ))}
        </span>
      ) : (
        <span className="ml-auto text-right text-[13px] text-muted-foreground">
          <OptionHint option={option} />
        </span>
      )}
    </li>
  )
}

/**
 * What one section lets the user change, folded under its card: a row per option with its
 * kind, its translated label and its range, choices or default. The title pair every section
 * has is one line at the end instead of two rows each.
 */
export function SectionOptions({ section }: { section: SectionView }) {
  const t = useTranslations("landing.pluginsPage.options")
  const titleActions = [section.title.rename && t("rename"), section.title.hide && t("hide")].filter(Boolean)
  const count = section.options.length + (titleActions.length > 0 ? 1 : 0)

  if (count === 0) return <p className="mt-2 text-[14px] text-muted-foreground">{t("none")}</p>

  return (
    <details className="group mt-1">
      <summary className="-mb-1 flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[14px] font-bold text-link [&::-webkit-details-marker]:hidden">
        {t("heading")}
        <span className="font-mono text-[13px] font-medium">{count}</span>
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="divide-y divide-border border-t-2 border-border text-[14px]">
        {section.options.map((option) => (
          <OptionRow key={option.key} option={option} />
        ))}
        {titleActions.length > 0 && (
          <li className="flex items-baseline gap-2 py-2">
            <Heading aria-hidden className="h-4 w-4 flex-none translate-y-0.5 text-muted-foreground" />
            <span className="font-bold">{t("title")}</span>
            <span className="ml-auto text-[13px] text-muted-foreground">{titleActions.join(" · ")}</span>
          </li>
        )}
      </ul>
    </details>
  )
}
