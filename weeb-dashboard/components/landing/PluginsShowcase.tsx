"use client"

import { useState } from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { PLUGIN_CATEGORIES, type PluginCategory, type PluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { SuspendedBadge } from "@/components/plugins/SuspendedBadge"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { PHONE_STICKERS, stickerImages } from "@/lib/landing/album"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { LANDING_PLUGINS } from "@/lib/landing/landing-plugins"
import { getPluginIcon } from "@/lib/plugin-icons"
import { groupByCategory } from "@/lib/plugins/catalog"
import { isComingSoon } from "@/lib/plugins/suspended"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { SectionHeading } from "./SectionHeading"
import { BUTTON_SECONDARY, TILE } from "./sticker"

const GITHUB_REPO_URL = "https://github.com/LucasHenriqueDiniz/WeebProfile"

// By category, so that each colour of the album comes together. What is coming soon goes last:
// the album stops at SHOWN, and it would take the place of a plugin that works.
const PLUGINS = groupByCategory(
  LANDING_PLUGINS.map(pluginMeta).filter((plugin): plugin is PluginMetadata => !!plugin),
  PLUGIN_CATEGORIES
)
  .flatMap((group) => group.plugins)
  .sort((a, b) => Number(isComingSoon(a.name)) - Number(isComingSoon(b.name)))

/** Five rows of four. A phone shows eight: its two columns made the album ten rows long. */
const SHOWN = 20
const SHOWN_ON_PHONE = 8

/**
 * The album: every platform as a sticker with one of its real cards, on the colour of its
 * category. Each leads to its page in /plugins, where all its sections are. It stops at
 * SHOWN: the chips bring the rest of a category, and the gallery has them all.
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
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {plugins.slice(0, SHOWN).map((plugin, index) => {
            const Icon = getPluginIcon(plugin.name)
            const style = CATEGORY_STYLE[plugin.category]
            const onPhone = category ? index < SHOWN_ON_PHONE : PHONE_STICKERS.includes(plugin.name)
            return (
              <li key={plugin.name} className={cn(!onPhone && "max-sm:hidden")}>
                <Link
                  href="/plugins"
                  hash={plugin.name}
                  title={t(`descriptions.${plugin.name}`, { defaultValue: plugin.description })}
                  className={cn(
                    "flex h-full flex-col rounded-[20px] border-2 border-foreground p-2 shadow-ledge-sm transition-[transform,box-shadow] duration-150 hover:-translate-y-1 hover:shadow-ledge active:translate-y-[3px] active:shadow-none",
                    style.page
                  )}
                >
                  {/* On a narrow sticker, the left of the card at a size that can be read. */}
                  <span className="block aspect-[4/3] overflow-hidden rounded-xl bg-paper lg:aspect-[11/7]">
                    <span className="block w-[150%] sm:w-[125%] lg:w-full">
                      {stickerImages(plugin.name).map((image) => (
                        <img
                          key={image.section}
                          src={`/previews/${plugin.name}/default/${image.section}.svg`}
                          alt=""
                          width={image.width}
                          height={image.height}
                          loading="lazy"
                          className="block h-auto w-full"
                        />
                      ))}
                    </span>
                  </span>
                  <span className="flex flex-1 items-center gap-2 px-1 pb-0.5 pt-2">
                    <span className={cn(TILE, "h-7 w-7 rounded-[9px] sm:h-8 sm:w-8", style.sticker)}>
                      {Icon ? <Icon className="h-4 w-4" /> : null}
                    </span>
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[14px] font-extrabold leading-tight sm:text-[15px]">
                      {plugin.displayName}
                      <SuspendedBadge pluginId={plugin.name} />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
        <p className="mt-6 text-[16px] text-muted-foreground">
          <b className="font-extrabold text-foreground">{t("missingTitle")}</b> {t("missingBody")}{" "}
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center font-bold text-link underline decoration-2 underline-offset-4"
          >
            {t("missingLink")}
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </p>
      </div>
    </section>
  )
}
