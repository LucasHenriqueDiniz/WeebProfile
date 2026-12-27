import { useEffect, useRef, useState } from "react"
import { PLUGIN_CATEGORIES, type PluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { ArrowRight, BarChart3, ChevronDown, Search, SquareTerminal, X } from "lucide-react"
import { Header } from "@/components/layout/Header"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { BUTTON_PRIMARY, SEGMENTED, segment, STICKER, TILE } from "@/components/landing/sticker"
import { SectionOptions } from "@/components/plugins/SectionOptions"
import { SuspendedBadge, SuspendedReason } from "@/components/plugins/SuspendedBadge"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { LANDING_PLUGINS } from "@/lib/landing/landing-plugins"
import { getPluginIcon } from "@/lib/plugin-icons"
import { catalogSearchTexts, describeSection, groupByCategory } from "@/lib/plugins/catalog"
import { pluginMatchesQuery } from "@/lib/plugins/plugin-search"
import { canStartWith, starterPath } from "@/lib/plugins/starter"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { withReturnTo } from "@/lib/return-to"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { useDocumentTitle } from "@/hooks/useDocumentTitle"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"

type StyleId = "default" | "terminal"

// The site's order and list, under their categories: the order of the index, and of "next".
const PLUGINS = groupByCategory(
  LANDING_PLUGINS.map(pluginMeta).filter((plugin): plugin is PluginMetadata => !!plugin),
  PLUGIN_CATEGORIES
).flatMap((group) => group.plugins)

const FIRST = PLUGINS[0]!.name

/** The plugin named by the URL's hash (/plugins#steam), or the first one. */
function pluginFromHash(): string {
  const id = typeof window === "undefined" ? "" : window.location.hash.slice(1)
  return PLUGINS.some((plugin) => plugin.name === id) ? id : FIRST
}

/** Where the plugin's button leads in the panel: the editor with it already on the card. */
function panelPath(plugin: string): string {
  if (plugin === "github_repo") return "/dashboard/new/repository"
  return starterPath(canStartWith(plugin) ? [plugin] : [])
}

function sectionIdsOf(plugin: string, style: StyleId): string[] {
  const sections = SECTION_PREVIEWS[plugin] ?? {}
  return Object.keys(sections).filter((id) => sections[id]![style])
}

/**
 * The public gallery: every section of every plugin, as the real SVGs the generator
 * produces (the same files the landing uses). It shows; the card is put together in the
 * panel, and each plugin's button opens the panel with that plugin on the card.
 *
 * One plugin at a time, as a page of the album in the colour of its category. The chosen
 * plugin is in the URL's hash, so /plugins#steam opens on Steam and can be shared. The index
 * is grouped and has a search over names, categories and section names, which is what keeps
 * it usable at 40 plugins; on a phone it folds into one button.
 */
export default function PluginsGalleryPage() {
  const t = useTranslations("landing.pluginsPage")
  useDocumentTitle(t("seoTitle"))
  const text = usePluginText()
  const { user } = useAuth()
  const [style, setStyle] = useState<StyleId>("default")
  const [activeId, setActiveId] = useState(pluginFromHash)
  const [indexOpen, setIndexOpen] = useState(false)
  const pageRef = useRef<HTMLElement>(null)

  // Back, forward and links to another #plugin while the page is open.
  useEffect(() => {
    const onHashChange = () => setActiveId(pluginFromHash())
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
  }, [])

  const select = (id: string) => {
    setActiveId(id)
    setIndexOpen(false)
    // replaceState, not location.hash: the router answers a hash change by scrolling to
    // the element with that id, under the fixed header.
    window.history.replaceState(window.history.state, "", `#${id}`)
    // To the top of the album page, when it is above the screen: from its last card the next
    // plugin would open at its own last card.
    const page = pageRef.current
    if (page && page.getBoundingClientRect().top < 0) page.scrollIntoView({ block: "start" })
  }

  const plugin = pluginMeta(activeId) ?? PLUGINS[0]!
  const next = PLUGINS[(PLUGINS.findIndex((item) => item.name === plugin.name) + 1) % PLUGINS.length]!
  const displayName = text.pluginName(plugin.name)
  const Icon = getPluginIcon(plugin.name)
  const colours = CATEGORY_STYLE[plugin.category]
  const sectionIds = sectionIdsOf(plugin.name, style)
  const path = panelPath(plugin.name)

  return (
    <div className="relative bg-background">
      <Header />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-24 sm:px-6 md:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="max-w-[640px]">
            <h1 className="font-display text-[34px] leading-[1.14] md:text-[52px]">{t("title")}</h1>
            <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">{t("subtitle")}</p>
          </div>
          {/* The whole gallery changes skin. */}
          <div className={SEGMENTED} role="group" aria-label={t("style")}>
            {(
              [
                { id: "default", icon: BarChart3, label: t("viewDefault") },
                { id: "terminal", icon: SquareTerminal, label: t("viewTerminal") },
              ] as const
            ).map(({ id, icon: StyleIcon, label }) => (
              <button
                type="button"
                key={id}
                aria-pressed={style === id}
                onClick={() => setStyle(id)}
                className={segment(style === id)}
              >
                <StyleIcon className="h-4 w-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 items-start gap-x-8 gap-y-4 md:mt-9 lg:grid-cols-[264px_minmax(0,1fr)]">
          <div className="sticky top-[72px] z-20 lg:top-20">
            <button
              type="button"
              aria-expanded={indexOpen}
              onClick={() => setIndexOpen(!indexOpen)}
              className={cn(STICKER, "flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 text-left lg:hidden")}
            >
              <span className={cn(TILE, colours.sticker)}>
                {Icon ? <Icon className="h-5 w-5" aria-hidden /> : null}
              </span>
              <span className="min-w-0 flex-1 truncate text-[17px] font-extrabold">{displayName}</span>
              <span className="text-[14px] font-bold text-muted-foreground">{t("all", { count: PLUGINS.length })}</span>
              <ChevronDown className={cn("mr-1 h-5 w-5 transition-transform", indexOpen && "rotate-180")} aria-hidden />
            </button>
            <nav
              aria-label={t("index")}
              className={cn(
                STICKER,
                "mt-2 max-h-[calc(100dvh-150px)] flex-col overflow-hidden lg:mt-0 lg:flex lg:max-h-[calc(100dvh-104px)]",
                indexOpen ? "flex" : "hidden"
              )}
            >
              <PluginIndex active={plugin.name} style={style} onSelect={select} />
            </nav>
          </div>

          <section
            ref={pageRef}
            id={plugin.name}
            className={cn(
              "min-w-0 scroll-mt-36 rounded-[24px] border-2 border-foreground p-4 sm:p-6 lg:scroll-mt-20",
              colours.page
            )}
          >
            <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
              <span className={cn(TILE, "h-14 w-14 rounded-2xl", colours.sticker)}>
                {Icon ? <Icon className="h-7 w-7" aria-hidden /> : null}
              </span>
              <div className="min-w-0 flex-1 basis-[260px]">
                <h2 className="font-display text-[28px] leading-[1.15] md:text-[34px]">{displayName}</h2>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-bold">
                  {text.categoryName(plugin.category)}
                  <span aria-hidden>·</span>
                  {sectionIds.length} {t("sections")}
                  <SuspendedBadge pluginId={plugin.name} />
                </p>
              </div>
              <Link href={user ? path : withReturnTo("/signup", path)} className={cn(BUTTON_PRIMARY, "max-sm:w-full")}>
                {canStartWith(plugin.name) ? t("createWith", { plugin: displayName }) : t("cta")}
                <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
              <div className="w-full max-w-[680px]">
                <p className="text-[16px] leading-relaxed">{text.pluginDescription(plugin.name)}</p>
                <SuspendedReason pluginId={plugin.name} className="mt-1.5" />
              </div>
            </div>

            {/* Columns, not a grid: a grid row is as tall as its tallest card, and sections
                of very different heights left holes. In columns each card sits right under
                the one before it; the order runs down each column. */}
            <ul key={`${plugin.name}/${style}`} className="mt-6 columns-1 gap-5 sm:columns-2">
              {sectionIds.map((sectionId) => {
                const meta = plugin.sections.find((section) => section.id === sectionId)
                const view = meta ? describeSection(meta, text.translate) : null
                const sectionName = view?.name ?? sectionId
                const size = SECTION_PREVIEWS[plugin.name]?.[sectionId]?.[style]
                return (
                  <li
                    key={sectionId}
                    className="mb-5 break-inside-avoid overflow-hidden rounded-2xl border-2 border-foreground bg-card"
                  >
                    <div className="bg-paper">
                      {/* width/height reserve the card's space before the lazy image loads. */}
                      <img
                        src={`/previews/${plugin.name}/${style}/${sectionId}.svg`}
                        alt={`${displayName}: ${sectionName}`}
                        width={size?.[0]}
                        height={size?.[1]}
                        loading="lazy"
                        // Never wider than it is, so that the letters of every card have the same size.
                        className="mx-auto block h-auto max-w-full"
                      />
                    </div>
                    <div className="border-t-2 border-border px-3.5 pb-3 pt-2.5">
                      <h3 className="font-body text-[16px] font-extrabold leading-tight">{sectionName}</h3>
                      {view?.description && (
                        <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">{view.description}</p>
                      )}
                      {view && <SectionOptions section={view} />}
                    </div>
                  </li>
                )
              })}
            </ul>

            <button
              type="button"
              onClick={() => select(next.name)}
              className="mt-4 flex min-h-14 w-full items-center justify-end gap-2 border-t-2 border-foreground/20 pt-3 text-right text-[16px] font-extrabold hover:underline hover:decoration-2 hover:underline-offset-4"
            >
              {t("next", { plugin: text.pluginName(next.name) })}
              <ArrowRight className="h-5 w-5 flex-none" aria-hidden />
            </button>
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

/** Every plugin under its category, with the search. */
function PluginIndex({
  active,
  style,
  onSelect,
}: {
  active: string
  style: StyleId
  onSelect: (plugin: string) => void
}) {
  const t = useTranslations("landing.pluginsPage")
  const text = usePluginText()
  const [query, setQuery] = useState("")
  const groups = groupByCategory(
    PLUGINS.filter((plugin) =>
      pluginMatchesQuery(catalogSearchTexts(plugin, text.translate, text.categoryName(plugin.category)), query)
    ),
    PLUGIN_CATEGORIES
  )
  const firstMatch = groups[0]?.plugins[0]

  return (
    <>
      <form
        role="search"
        onSubmit={(event) => {
          // Enter opens the first match.
          event.preventDefault()
          if (firstMatch) onSelect(firstMatch.name)
        }}
        className="relative flex-none border-b-2 border-foreground"
      >
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && setQuery("")}
          aria-label={t("search.label")}
          placeholder={t("search.placeholder")}
          className="h-12 w-full rounded-t-[18px] bg-transparent pl-11 pr-11 text-base placeholder:text-muted-foreground focus-visible:outline-offset-[-3px] lg:text-[15px] [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("search.clear")}
            className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        )}
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {/* Always mounted: screen readers announce a live region's changes, not one that
            appears already filled. */}
        <p role="status" className="p-2 text-[15px] text-muted-foreground empty:hidden">
          {groups.length === 0 ? t("search.empty", { query: query.trim() }) : null}
        </p>
        {groups.map((group) => (
          <section key={group.category} className="pb-2">
            <h3 className="flex items-center gap-2 px-2 pb-1 pt-2 font-body text-[14px] font-extrabold">
              <span
                aria-hidden
                className={cn(
                  "h-3 w-3 rounded-full border-2 border-foreground",
                  CATEGORY_STYLE[group.category].sticker
                )}
              />
              {text.categoryName(group.category)}
            </h3>
            <ul>
              {group.plugins.map(({ name }) => {
                const Icon = getPluginIcon(name)
                const isActive = name === active
                return (
                  <li key={name}>
                    <button
                      type="button"
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => onSelect(name)}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[15px] font-bold transition-colors",
                        isActive ? "bg-foreground text-background" : "hover:bg-accent"
                      )}
                    >
                      {Icon ? <Icon className="h-5 w-5 flex-none" aria-hidden /> : null}
                      <span className="min-w-0 flex-1 truncate">{text.pluginName(name)}</span>
                      <SuspendedBadge pluginId={name} />
                      <span className={cn("font-mono text-[13px] font-medium", !isActive && "text-muted-foreground")}>
                        {sectionIdsOf(name, style).length}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
