"use client"

import { useMemo, useState } from "react"
import { ChevronRight, Search, X } from "lucide-react"
import { CUSTOM_SECTION } from "@weeb/weeb-plugins/custom"
import { PLUGIN_CATEGORIES, type PluginCategory, type PluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { TILE } from "@/components/landing/sticker"
import { SuspendedBadge } from "@/components/plugins/SuspendedBadge"
import { useTranslations } from "@/i18n/use-translations"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { LANDING_PLUGINS } from "@/lib/landing/landing-plugins"
import { getPluginIcon } from "@/lib/plugin-icons"
import { catalogSearchTexts, groupByCategory, searchSections } from "@/lib/plugins/catalog"
import { pluginMatchesQuery } from "@/lib/plugins/plugin-search"
import { accountKeys, publicRequiredFields } from "@/lib/plugins/required-fields"
import { isSuspended } from "@/lib/plugins/suspended"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { hasOptions } from "./SectionOptionsForm"
import { SectionSticker, STICKER_GRID } from "./SectionSticker"
import type { PluginWorkspace } from "./usePluginWorkspace"

/** The profile plugins in the site's order; the repository card has its own editor. */
const PROFILE_PLUGINS = LANDING_PLUGINS.filter((id) => id !== "github_repo")
  .map(pluginMeta)
  .filter((plugin): plugin is PluginMetadata => !!plugin)
const SECTION_COUNT = PROFILE_PLUGINS.reduce((total, plugin) => total + plugin.sections.length, 0)

/** Sections shown for a search before "show more". */
const FIRST_MATCHES = 12

/**
 * Where the person finds what to put on the card. Every plugin, under its category, with what
 * it asks for; typing searches plugins and sections at once, and a section found goes on the
 * card from there. Made for twice what there is: 40 plugins are 20 short rows here, one
 * category at a time if they want, and 250 sections are never listed without being asked for.
 */
export function Catalog({ workspace }: { workspace: PluginWorkspace }) {
  const t = useTranslations("wizard.editor")
  const text = usePluginText()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<PluginCategory | null>(null)
  const [showAll, setShowAll] = useState(false)
  const { plugins, style, toggleSection, view } = workspace
  const searching = query.trim() !== ""

  const matches = PROFILE_PLUGINS.filter((plugin) =>
    searching
      ? pluginMatchesQuery(
          // The section names are left to the list of sections below.
          catalogSearchTexts({ ...plugin, sections: [] }, text.translate, text.categoryName(plugin.category)),
          query
        )
      : !category || plugin.category === category
  )
  const groups = groupByCategory(matches, PLUGIN_CATEGORIES)
  const sections = useMemo(
    () => searchSections(PROFILE_PLUGINS, text.translate, query),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query]
  )
  const shownSections = showAll ? sections : sections.slice(0, FIRST_MATCHES)
  const categories = PLUGIN_CATEGORIES.filter((id) => PROFILE_PLUGINS.some((plugin) => plugin.category === id))

  return (
    <div className="p-4 lg:p-5">
      <div role="search" className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setShowAll(false)
          }}
          onKeyDown={(event) => event.key === "Escape" && setQuery("")}
          aria-label={t("search")}
          placeholder={t("searchPlaceholder", { plugins: PROFILE_PLUGINS.length, sections: SECTION_COUNT })}
          className="h-12 w-full text-ellipsis rounded-2xl border-2 border-foreground bg-card pl-11 pr-12 text-base placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("searchClear")}
            className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {!searching && (
        <div
          role="group"
          aria-label={t("categories")}
          className="scrollbar-hide -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:-mx-5 lg:px-5"
        >
          {[null, ...categories].map((id) => {
            const active = id === category
            return (
              <button
                key={id ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(id)}
                className={cn(
                  "min-h-10 flex-none whitespace-nowrap rounded-xl border-2 px-3 text-[14px] font-bold transition-colors",
                  active ? "border-foreground" : "border-transparent hover:border-border",
                  id
                    ? cn(CATEGORY_STYLE[id].page, "text-foreground")
                    : active
                      ? "bg-foreground text-background"
                      : "bg-muted"
                )}
              >
                {id ? text.categoryName(id) : t("all")}
              </button>
            )
          })}
        </div>
      )}

      {/* Always mounted: a live region is read when it changes, not when it appears. */}
      <p role="status" className="mt-4 text-[15px] text-muted-foreground empty:hidden">
        {searching && groups.length === 0 && sections.length === 0 ? t("searchEmpty", { query: query.trim() }) : null}
      </p>

      {searching ? (
        <>
          {matches.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-2 text-[15px] font-extrabold">{t("platforms")}</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {matches.map((plugin) => (
                  <PluginRow key={plugin.name} plugin={plugin.name} workspace={workspace} />
                ))}
              </ul>
            </section>
          )}
          {sections.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-2 text-[15px] font-extrabold">{t("sections", { count: sections.length })}</h3>
              <ul className={STICKER_GRID}>
                {shownSections.map(({ plugin, section }) => (
                  <SectionSticker
                    key={`${plugin}/${section}`}
                    plugin={plugin}
                    section={section}
                    style={style}
                    showPlugin
                    onCard={!!plugins[plugin]?.enabled && !!plugins[plugin]?.sections.includes(section)}
                    onToggle={() => {
                      const adding = !plugins[plugin]?.enabled || !plugins[plugin]?.sections.includes(section)
                      toggleSection(plugin, section)
                      // A drawing is chosen as it is added
                      if (section === CUSTOM_SECTION && adding) view.open(plugin, section)
                    }}
                    onAdjust={hasOptions(plugin, section) ? () => view.open(plugin, section) : undefined}
                  />
                ))}
              </ul>
              {sections.length > shownSections.length && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="mt-3 min-h-11 w-full rounded-xl border-2 border-foreground bg-card text-[15px] font-bold hover:bg-accent"
                >
                  {t("more", { count: sections.length - shownSections.length })}
                </button>
              )}
            </section>
          )}
        </>
      ) : (
        groups.map((group) => (
          <section key={group.category} className="mt-5">
            <h3 className="mb-2 text-[15px] font-extrabold">{text.categoryName(group.category)}</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {group.plugins.map((plugin) => (
                <PluginRow key={plugin.name} plugin={plugin.name} workspace={workspace} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

/** A plugin in the list: what is on the card from it, or what it will ask for. */
function PluginRow({ plugin, workspace }: { plugin: string; workspace: PluginWorkspace }) {
  const t = useTranslations("wizard.editor")
  const { pluginName } = usePluginText()
  const { plugins, missingConfigs, secretsPresence, view } = workspace
  const meta = pluginMeta(plugin)!
  const Icon = getPluginIcon(plugin)
  const state = plugins[plugin]
  const onCard = state?.enabled ? (state.sections?.length ?? 0) : 0
  const missing = onCard > 0 && missingConfigs.some((item) => item.plugin === plugin)
  const suspended = isSuspended(plugin)

  const keys = accountKeys(meta)
  const savedKeys = keys.every((key) => secretsPresence[plugin]?.[key]?.exists)
  const asksKey = keys.length > 0 && !savedKeys
  const asksUser = publicRequiredFields(meta).length > 0
  const needs =
    asksKey && asksUser ? "both" : asksKey ? "key" : asksUser ? "user" : keys.length > 0 ? "ready" : "nothing"

  return (
    <li>
      <button
        id={`catalog-${plugin}`}
        type="button"
        onClick={() => view.open(plugin)}
        className={cn(
          "flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 bg-card py-2 pl-2.5 pr-2 text-left transition-colors hover:border-foreground",
          onCard > 0 ? "border-foreground" : "border-border",
          suspended && "border-dashed"
        )}
      >
        <span className={cn(TILE, CATEGORY_STYLE[meta.category].sticker, suspended && "opacity-60")}>
          {Icon ? <Icon className="h-5 w-5" /> : null}
        </span>
        <span className="min-w-0 flex-1">
          {/* The badge goes under the name when both do not fit: it never cuts the name short. */}
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="max-w-full truncate text-[15px] font-extrabold leading-tight">{pluginName(plugin)}</span>
            <SuspendedBadge pluginId={plugin} />
          </span>
          <span
            className={cn(
              "block truncate text-[13px]",
              missing ? "font-bold text-foreground" : "text-muted-foreground"
            )}
          >
            {missing
              ? t("rowMissing")
              : onCard > 0
                ? t("rowOnCard", { count: onCard, total: meta.sections.length })
                : `${t("sectionCount", { count: meta.sections.length })} · ${t(`needs.${needs}`)}`}
          </span>
        </span>
        {missing ? (
          <span aria-hidden className="h-3 w-3 flex-none rounded-full border-2 border-foreground bg-amber-400" />
        ) : onCard > 0 ? (
          <span
            aria-hidden
            className="flex h-6 min-w-6 flex-none items-center justify-center rounded-lg bg-cyan-400 px-1.5 text-[13px] font-extrabold text-[#14142b]"
          >
            {onCard}
          </span>
        ) : null}
        <ChevronRight aria-hidden className="h-5 w-5 flex-none text-muted-foreground" />
      </button>
    </li>
  )
}
