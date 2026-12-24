"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { ArrowRight, RotateCw, Search } from "lucide-react"
import { TemplatePacks } from "@/components/landing/TemplatePacks"
import { BUTTON_PRIMARY, BUTTON_SECONDARY, STICKER } from "@/components/landing/sticker"
import { SiteHeading } from "@/components/layout/SitePage"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "@/hooks/useAuth"
import { useDocumentTitle } from "@/hooks/useDocumentTitle"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { templateApi } from "@/lib/api"
import { mapApiToTemplates } from "@/lib/template-mapper"
import {
  createGalleryLoader,
  distinctValues,
  gallerySource,
  showsGalleryToolbar,
  sortTemplates,
  type GalleryState,
} from "@/lib/templates/gallery"
import { fetchPublicTemplates, keptPublicTemplates, type ApiTemplates } from "@/lib/templates/public-templates"
import { cn } from "@/lib/utils"
import type { Template } from "@/types/template"

const FIELD =
  "h-11 rounded-xl border-2 border-foreground bg-card text-[15px] font-bold focus:ring-2 focus:ring-ring focus:ring-offset-0"

const toTemplates = (answer: ApiTemplates): Template[] => mapApiToTemplates(answer.templates ?? [])
const ownTemplates = async () => toTemplates(await templateApi.list())
const publicTemplates = async () => toTemplates(await fetchPublicTemplates())

/**
 * The templates gallery. The public list goes out at once; once Clerk knows a
 * signed-in visitor, their own list (their templates and likes) replaces it, and only
 * the latest request lands (createGalleryLoader). The page used to ask for the
 * authenticated list first, so every signed-out visit started with a 401.
 */
export function TemplatesPageClient() {
  const t = useTranslations("templatesPage")
  useDocumentTitle(t("seoTitle"))
  const { user, loading: authLoading } = useAuth()
  const [{ templates, loading, failed }, setGallery] = useState<GalleryState>(() => {
    const kept = keptPublicTemplates()
    return { templates: kept ? toTemplates(kept) : [], loading: !kept, failed: false }
  })
  const [searchTerm, setSearchTerm] = useState("")
  const [styleFilter, setStyleFilter] = useState("all")
  const [themeFilter, setThemeFilter] = useState("all")
  const [sortByValue, setSortByValue] = useState("newest")

  // One list at a time: the public one, or the visitor's own once Clerk knows them.
  const source = gallerySource(authLoading, Boolean(user))
  const loadGallery = useMemo(() => createGalleryLoader(setGallery), [])
  const load = useCallback(() => loadGallery(source === "mine" ? ownTemplates : publicTemplates), [loadGallery, source])

  useEffect(() => {
    void load()
  }, [load, user?.id])

  // Only the styles and themes some template uses: a filter that can come up empty
  // is a control with nothing behind it.
  const availableStyles = useMemo(() => distinctValues(templates, "style"), [templates])
  const availableThemes = useMemo(() => distinctValues(templates, "theme"), [templates])
  const showToolbar = showsGalleryToolbar(templates.length)

  const visible = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    const filtered = templates.filter(
      (template) =>
        (!term ||
          template.name.toLowerCase().includes(term) ||
          template.description.toLowerCase().includes(term) ||
          template.platforms.some((platform) => platform.toLowerCase().includes(term))) &&
        (styleFilter === "all" || template.style === styleFilter) &&
        (themeFilter === "all" || template.theme === themeFilter)
    )
    return sortTemplates(filtered, sortByValue)
  }, [templates, searchTerm, styleFilter, themeFilter, sortByValue])

  const filtering = searchTerm.trim() !== "" || styleFilter !== "all" || themeFilter !== "all"
  const clearFilters = () => {
    setSearchTerm("")
    setStyleFilter("all")
    setThemeFilter("all")
  }

  return (
    <>
      <SiteHeading title={t("title")} subtitle={t("subtitle")} />

      {/* Search and filters only once the gallery outgrows two rows, see showsGalleryToolbar. */}
      {showToolbar && (
        <div className="mt-8 flex flex-col gap-3 md:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">{t("searchPlaceholder")}</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder={t("searchPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(FIELD, "w-full pl-10 pr-3 outline-none placeholder:text-muted-foreground")}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            {availableStyles.length > 1 && (
              <Select value={styleFilter} onValueChange={setStyleFilter}>
                <SelectTrigger className={cn(FIELD, "w-[170px]")} aria-label={t("filters.style.label")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("filters.style.all")}</SelectItem>
                  {availableStyles.map((style) => (
                    <SelectItem key={style} value={style}>
                      {t(`filters.style.${style}`, { defaultValue: style })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {availableThemes.length > 1 && (
              <Select value={themeFilter} onValueChange={setThemeFilter}>
                <SelectTrigger className={cn(FIELD, "w-[170px]")} aria-label={t("filters.theme.label")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("filters.theme.all")}</SelectItem>
                  {availableThemes.map((theme) => (
                    <SelectItem key={theme} value={theme}>
                      {t(`filters.theme.${theme}`, { defaultValue: theme.charAt(0).toUpperCase() + theme.slice(1) })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={sortByValue} onValueChange={setSortByValue}>
              <SelectTrigger className={cn(FIELD, "w-[170px]")} aria-label={t("sort.label")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{t("sort.newest")}</SelectItem>
                <SelectItem value="oldest">{t("sort.oldest")}</SelectItem>
                <SelectItem value="mostLiked">{t("sort.mostLiked")}</SelectItem>
                <SelectItem value="name">{t("sort.name")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="mt-4">
        {loading && templates.length === 0 ? (
          <TemplatePacks phone="column" templates={[]} waiting />
        ) : failed && templates.length === 0 ? (
          <div className={cn(STICKER, "mt-6 px-6 py-12 text-center")} role="alert">
            <h2 className="font-display text-[24px] leading-tight">{t("loadError")}</h2>
            <button type="button" onClick={() => void load()} className={cn(BUTTON_SECONDARY, "mt-6")}>
              <RotateCw className="h-4 w-4" />
              {t("retry")}
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className={cn(STICKER, "mt-6 px-6 py-12 text-center")}>
            <h2 className="font-display text-[24px] leading-tight">{t("noTemplatesFound")}</h2>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">{t("noTemplatesFoundDescription")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {filtering && (
                <button type="button" onClick={clearFilters} className={BUTTON_SECONDARY}>
                  {t("clearFilters")}
                </button>
              )}
              <Link href="/dashboard/new" className={BUTTON_PRIMARY}>
                {t("createYourOwn")}
              </Link>
            </div>
          </div>
        ) : (
          <TemplatePacks phone="column" templates={visible} />
        )}
      </div>

      {/* The way out when none of them fits. */}
      <section className={cn(STICKER, "relative mt-28 flex flex-wrap items-center gap-x-8 gap-y-5 p-5 sm:p-7")}>
        <img
          src="/sora/sora_main-384.webp"
          alt=""
          width={384}
          height={382}
          loading="lazy"
          className="absolute bottom-full right-6 -mb-0.5 w-[96px] sm:right-10 sm:w-[112px]"
        />
        <div className="min-w-0 flex-1 basis-[320px]">
          <h2 className="font-display text-[24px] leading-tight md:text-[28px]">{t("scratch.title")}</h2>
          <p className="mt-1.5 max-w-[560px] text-[16px] leading-relaxed text-muted-foreground">
            {t("scratch.subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:flex-col">
          <Link href="/plugins" className={BUTTON_SECONDARY}>
            {t("scratch.browsePlugins")}
          </Link>
          <Link href="/dashboard/new" className={BUTTON_PRIMARY}>
            {t("scratch.cta")}
            <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  )
}
