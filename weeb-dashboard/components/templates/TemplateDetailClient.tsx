"use client"

import { useEffect, useState } from "react"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { ArrowLeft, ArrowRight, BarChart3, Check, Heart, Share2, SquareTerminal } from "lucide-react"
import { BUTTON_ICON, BUTTON_PRIMARY, BUTTON_SECONDARY, CHIP, STICKER, TILE } from "@/components/landing/sticker"
import PageWaiting from "@/components/loading/PageWaiting"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useAuth } from "@/hooks/useAuth"
import { useDocumentTitle } from "@/hooks/useDocumentTitle"
import { useNoIndex } from "@/hooks/useNoIndex"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { templateApi } from "@/lib/api"
import { readStyleUiConfig, type StyleUiConfig } from "@/lib/config/svg-config-helpers"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { getPluginIcon } from "@/lib/plugin-icons"
import { usePluginI18n } from "@/lib/plugins/i18n-helper"
import { mapApiToTemplate } from "@/lib/template-mapper"
import { useTemplateDescription } from "@/lib/templates/template-description"
import { fetchPublicTemplate, keptPublicTemplate } from "@/lib/templates/public-templates"
import { templateWizardHref } from "@/lib/templates/template-route"
import { effectiveTheme, templatePlugins, themeSwatch } from "@/lib/templates/template-view"
import { cn } from "@/lib/utils"
import type { Template } from "@/types/template"
import { TemplatePreview } from "./TemplatePreview"

type LoadedTemplate = Template & { ui: StyleUiConfig }

const METADATA = PLUGINS_METADATA as Record<string, any>

/** The API said there is no such template. A network failure says nothing about the template. */
function isNotFound(error: unknown) {
  return (error as { status?: number } | null)?.status === 404
}

/** Keeps a page that the API says does not exist out of search engines while it is shown. */
function NoIndex() {
  useNoIndex()
  return null
}

/** A plugin's name and its sections' names in the page's language. */
function usePluginText() {
  const { tWithFallback } = usePluginI18n()
  const translated = (key: string | undefined, fallback: string) =>
    key ? tWithFallback(key.replace(/^plugins\./, ""), fallback) : fallback
  return {
    pluginName: (id: string) => {
      const meta = METADATA[id]
      return meta ? translated(meta.i18nKey?.displayName, meta.displayName) : id
    },
    sectionName: (pluginId: string, sectionId: string) => {
      const section = (METADATA[pluginId]?.sections as any[] | undefined)?.find((s) => s.id === sectionId)
      return section ? translated(section.i18nKey?.name, section.name) : sectionId
    },
  }
}

function toLoaded(apiTemplate: any): LoadedTemplate {
  return {
    ...mapApiToTemplate(apiTemplate),
    size: apiTemplate.size || "full",
    customCss: apiTemplate.customCss || undefined,
    ui: readStyleUiConfig(apiTemplate.uiConfig),
  }
}

/**
 * One template: the card as it comes out, what is in it, and the way into the editor.
 *
 * Fetched without the session first, so a public template shows at once; once Clerk
 * says who is visiting, a signed-in visitor fetches it again with the session, which
 * brings their like and opens their own private templates.
 */
export function TemplateDetailClient({ templateId }: { templateId: string }) {
  const t = useTranslations("templatesPage")
  const templateDescription = useTemplateDescription()
  const { pluginName, sectionName } = usePluginText()
  const { user, loading: authLoading } = useAuth()
  const [loaded, setTemplate] = useState<LoadedTemplate | null>(() => {
    const kept = keptPublicTemplate(templateId)
    return kept && toLoaded(kept.template)
  })
  // Moving from one template to another, the previous one is not this page's.
  const template = loaded?.id === templateId ? loaded : null
  useDocumentTitle(template?.name)
  // Which fetch last settled, so "not found" waits for the one that matters.
  const [settled, setSettled] = useState<string | null>(null)
  // The request whose answer was a 404: only that one may keep the page out of search engines.
  const [missingRequest, setMissingRequest] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)

  const userId = user?.id
  const request = `${templateId}:${userId ?? "anonymous"}`
  useEffect(() => {
    let cancelled = false
    const fetchTemplate = userId ? templateApi.get(templateId) : fetchPublicTemplate(templateId)
    fetchTemplate
      .then((data) => {
        if (!cancelled) setTemplate(toLoaded(data.template))
      })
      // A failure keeps a template already on screen; with none, it is "not found".
      .catch((error) => {
        if (!cancelled && isNotFound(error)) setMissingRequest(request)
      })
      .finally(() => {
        if (!cancelled) setSettled(request)
      })
    return () => {
      cancelled = true
    }
  }, [templateId, userId, request])

  // "Not found" only once Clerk has answered and the fetch for that answer has
  // settled. The owner of a private template reloading the page got a 401 from the
  // anonymous fetch and saw "not found" until the signed-in one came back.
  const loading = !template && (authLoading || settled !== request)
  const missing = !template && missingRequest === request

  const handleLike = async () => {
    if (!template) return
    const liked = !template.liked
    setTemplate({ ...template, liked, likes: Math.max(0, (template.likes ?? 0) + (liked ? 1 : -1)) })
    try {
      if (liked) await templateApi.like(template.id)
      else await templateApi.unlike(template.id)
    } catch {
      setTemplate(template)
    }
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2000)
    } catch {
      // Clipboard refused (insecure context, permissions): the address bar still has it.
    }
  }

  // In the shape of this page, like every other wait of the site.
  if (loading) return <PageWaiting />

  if (!template) {
    return (
      <div className={cn(STICKER, "mx-auto max-w-[480px] p-6 text-center sm:p-8")}>
        {missing && <NoIndex />}
        <img src="/sora/sora-lost.webp" alt="" width={440} height={393} className="mx-auto h-auto w-[150px]" />
        <h1 className="mt-4 font-display text-[26px] leading-tight">{t("templateNotFound")}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{t("templateNotFoundDescription")}</p>
        <Link href="/templates" className={cn(BUTTON_PRIMARY, "mt-5 w-full")}>
          {t("backToGallery")}
        </Link>
      </div>
    )
  }

  const plugins = templatePlugins(template)
  const theme = effectiveTheme(template.style, template.theme)
  const themeLabel =
    theme === "default"
      ? t("filters.theme.default")
      : t(`filters.theme.${theme}`, { defaultValue: theme.charAt(0).toUpperCase() + theme.slice(1) })
  const StyleIcon = template.style === "terminal" ? SquareTerminal : BarChart3
  const likeLabel = template.liked ? t("unlikeTemplate") : t("likeTemplate")
  const shareLabel = shareCopied ? t("share.copied") : t("shareTemplate")
  const extras = [
    template.style === "terminal" && template.ui.hideTerminalEmojis && t("detail.noEmojis"),
    template.style === "terminal" && template.ui.hideTerminalHeader && t("detail.noHeader"),
    template.ui.colorMode === "auto" && t("detail.autoColor"),
  ].filter((extra): extra is string => Boolean(extra))

  return (
    <>
      <div className="flex items-start gap-1">
        <Link href="/templates" aria-label={t("backToTemplates")} className={cn(BUTTON_ICON, "-ml-3 md:mt-1.5")}>
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 max-w-[720px]">
          <h1 className="font-display text-[30px] leading-[1.14] [text-wrap:balance] md:text-[44px]">
            {template.name}
          </h1>
          <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground [text-wrap:pretty]">
            {templateDescription(template)}
          </p>
        </div>
      </div>

      {/* As the page of a saved card: the README as wide as the card, and beside it what to do with it. */}
      <div
        className={cn(
          "mt-6 grid items-start gap-5 md:mt-8 lg:gap-6",
          template.size === "full"
            ? "lg:grid-cols-[minmax(0,1fr)_340px]"
            : "lg:grid-cols-[minmax(0,467px)_minmax(0,1fr)]"
        )}
      >
        <div className={cn(STICKER, "overflow-hidden lg:col-start-2 lg:row-start-1")}>
          <div className="p-5">
            <div className="flex flex-wrap gap-3">
              <Link href={templateWizardHref(template.id)} className={cn(BUTTON_PRIMARY, "flex-1")}>
                {t("useTemplate")}
                <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
              {/* Likes need an account: signed out, the heart only ever answered 401. */}
              {user && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={handleLike}
                      aria-label={likeLabel}
                      aria-pressed={Boolean(template.liked)}
                      className={cn(BUTTON_SECONDARY, "px-3.5")}
                    >
                      <Heart className={cn("h-5 w-5", template.liked && "fill-pink-500 text-pink-500")} />
                      {(template.likes ?? 0) > 0 && <span className="tabular-nums">{template.likes}</span>}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{likeLabel}</TooltipContent>
                </Tooltip>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label={shareLabel}
                    className={cn(BUTTON_SECONDARY, "px-3.5")}
                  >
                    {shareCopied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}
                  </button>
                </TooltipTrigger>
                <TooltipContent>{shareLabel}</TooltipContent>
              </Tooltip>
              <span className="sr-only" aria-live="polite">
                {shareCopied ? t("share.copied") : ""}
              </span>
            </div>
            <p className="mt-3 text-[14px] text-muted-foreground">{t("detail.useHint")}</p>
          </div>

          <section className="border-t-2 border-border p-5">
            <h2 className="font-body text-[17px] font-extrabold">{t("detail.inside")}</h2>
            <ul className="mt-3 space-y-3.5">
              {plugins.map(({ id, sections }) => {
                const Icon = getPluginIcon(id)
                const category = METADATA[id]?.category as keyof typeof CATEGORY_STYLE | undefined
                return (
                  <li key={id} className="flex gap-3">
                    <span className={cn(TILE, category ? CATEGORY_STYLE[category]?.sticker : "bg-muted")}>
                      {Icon ? <Icon className="h-5 w-5" /> : null}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[16px] font-bold leading-tight">{pluginName(id)}</div>
                      <p className="mt-0.5 text-[15px] leading-snug text-muted-foreground">
                        {sections.map((sectionId) => sectionName(id, sectionId)).join(", ")}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="border-t-2 border-border p-5">
            <h2 className="font-body text-[17px] font-extrabold">{t("detail.look")}</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[15px]">
              <dt className="text-muted-foreground">{t("style")}</dt>
              <dd className="flex items-center gap-2 font-bold">
                <StyleIcon className="h-4 w-4" aria-hidden />
                {t(`filters.style.${template.style}`)}
              </dd>
              <dt className="text-muted-foreground">{t("theme")}</dt>
              <dd className="flex items-center gap-2 font-bold">
                <span
                  className="h-4 w-4 rounded-full border-2 border-foreground"
                  style={{ backgroundColor: themeSwatch(template.style, theme, template.ui.customThemeColors) }}
                />
                {themeLabel}
              </dd>
              <dt className="text-muted-foreground">{t("detail.size")}</dt>
              <dd className="font-bold">{template.size === "half" ? t("sizes.half") : t("sizes.full")}</dd>
            </dl>
            {extras.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {extras.map((extra) => (
                  <span key={extra} className={CHIP}>
                    {extra}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        <figure className="min-w-0 overflow-hidden rounded-[20px] border-2 border-foreground bg-card lg:col-start-1 lg:row-start-1">
          <figcaption className="flex min-h-12 flex-wrap items-center gap-x-3 border-b-2 border-foreground px-4 py-2 text-[14px] text-muted-foreground">
            <span className="font-mono font-medium text-foreground">README.md</span>
            {t("detail.sampleData")}
          </figcaption>
          <div className="bg-paper p-3 md:p-6">
            <div className="mx-auto" style={{ maxWidth: template.size === "full" ? 830 : 415 }}>
              <TemplatePreview template={template} ui={template.ui} customCss={template.customCss} />
            </div>
          </div>
        </figure>
      </div>
    </>
  )
}
