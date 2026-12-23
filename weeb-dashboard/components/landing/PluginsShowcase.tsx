"use client"

import { useState } from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { PLUGIN_CATEGORIES, type PluginCategory, type PluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { SuspendedBadge } from "@/components/plugins/SuspendedBadge"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { LANDING_PLUGINS } from "@/lib/landing/landing-plugins"
import { getPluginIcon } from "@/lib/plugin-icons"
import { groupByCategory } from "@/lib/plugins/catalog"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { SectionHeading } from "./SectionHeading"
import { BUTTON_SECONDARY, TILE } from "./sticker"

const GITHUB_REPO_URL = "https://github.com/LucasHenriqueDiniz/WeebProfile"

/** The first section of the plugin that has a default-style preview, with its size. */
function firstPreview(plugin: string) {
  for (const [section, sizes] of Object.entries(SECTION_PREVIEWS[plugin] ?? {})) {
    if (sizes.default) return { section, width: sizes.default[0], height: sizes.default[1] }
  }
  return null
}

// By category, so that each colour of the album comes together.
const PLUGINS = groupByCategory(
  LANDING_PLUGINS.map(pluginMeta).filter((plugin): plugin is PluginMetadata => !!plugin),
  PLUGIN_CATEGORIES
).flatMap((group) => group.plugins)

/**
 * The album: every platform as a sticker with one of its real cards, on the colour of its
 * category. Each leads to its page in /plugins, where all its sections are. The chips leave
 * one category at a time, which is how the grid holds with twice as many.
 */
export function PluginsShowcase() {
  const t = useTranslations("landing.plugins")
  const categories = PLUGIN_CATEGORIES.filter((category) => PLUGINS.some((plugin) => plugin.category === category))
  const [category, setCategory] = useState<PluginCategory | null>(null)
  const plugins = category ? PLUGINS.filter((plugin) => plugin.category === category) : PLUGINS

  return (
    <section id="plugins" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading title={t("title")} subtitle={t("subtitle")} />
          <Link href="/plugins" className={BUTTON_SECONDARY}>
            {t("gallery")}
            <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </div>
        {/* One row to swipe on a phone, where wrapped chips took four lines. */}
        <div
          role="group"
          aria-label={t("filter")}
          className="scrollbar-hide -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {[null, ...categories].map((option) => {
            const active = option === category
            const count = option ? PLUGINS.filter((plugin) => plugin.category === option).length : PLUGINS.length
            return (
              <button
                type="button"
                key={option ?? "all"}
                aria-pressed={active}
                onClick={() => setCategory(option)}
                className={cn(
                  "inline-flex min-h-11 flex-none items-center gap-1.5 rounded-xl border-2 px-3.5 text-[15px] font-bold transition-colors",
                  active ? "border-foreground" : "border-transparent hover:border-border",
                  option ? CATEGORY_STYLE[option].page : active ? "bg-foreground text-background" : "bg-muted"
                )}
              >
                {option ? t(`categories.${option}`) : t("all")}
                <span className="font-mono text-[13px] font-medium opacity-70">{count}</span>
              </button>
            )
          })}
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {plugins.map((plugin) => {
            const Icon = getPluginIcon(plugin.name)
            const style = CATEGORY_STYLE[plugin.category]
            const preview = firstPreview(plugin.name)
            return (
              <li key={plugin.name}>
                <Link
                  href="/plugins"
                  hash={plugin.name}
                  title={t(`descriptions.${plugin.name}`, { defaultValue: plugin.description })}
                  className={cn(
                    "flex h-full flex-col rounded-[20px] border-2 border-foreground p-2 shadow-ledge-sm transition-[transform,box-shadow] duration-150 hover:-translate-y-1 hover:shadow-ledge active:translate-y-[3px] active:shadow-none",
                    style.page
                  )}
                >
                  <span className="block h-[116px] overflow-hidden rounded-xl bg-paper">
                    {preview && (
                      <img
                        src={`/previews/${plugin.name}/default/${preview.section}.svg`}
                        alt=""
                        width={preview.width}
                        height={preview.height}
                        loading="lazy"
                        className="block h-auto w-full"
                      />
                    )}
                  </span>
                  <span className="flex flex-1 items-center gap-2 px-1 pb-0.5 pt-2">
                    <span className={cn(TILE, "h-8 w-8 rounded-[10px]", style.sticker)}>
                      {Icon ? <Icon className="h-4 w-4" /> : null}
                    </span>
                    <span className="min-w-0 text-[15px] font-extrabold leading-tight [overflow-wrap:anywhere]">
                      {plugin.displayName}
                      <SuspendedBadge pluginId={plugin.name} className="mt-0.5" />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
          <li>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full min-h-[172px] flex-col justify-center gap-1 rounded-[20px] border-2 border-dashed border-foreground/60 p-4 transition-colors hover:border-foreground hover:bg-card"
            >
              <span className="text-[17px] font-extrabold">{t("missingTitle")}</span>
              <span className="text-[14px] leading-snug text-muted-foreground">
                {t("missingBody")}{" "}
                <span className="inline-flex items-center font-bold text-link underline decoration-2 underline-offset-2">
                  {t("missingLink")}
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </span>
              </span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  )
}
