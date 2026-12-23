"use client"

import { useEffect, useState } from "react"
import { ArrowRight, BookMarked, Check, LayoutTemplate } from "lucide-react"
import { PLUGIN_CATEGORIES, type PluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { BUTTON_PRIMARY, STICKER, STICKER_LIFT, TILE } from "@/components/landing/sticker"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { LANDING_PLUGINS } from "@/lib/landing/landing-plugins"
import { getPluginIcon } from "@/lib/plugin-icons"
import { groupByCategory } from "@/lib/plugins/catalog"
import { canStartWith, starterPath, starterSections } from "@/lib/plugins/starter"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { usePublicTemplatesStore } from "@/lib/stores/public-templates.store"
import { templateWizardHref } from "@/lib/templates/template-route"
import { templatePlugins } from "@/lib/templates/template-view"
import { cn } from "@/lib/utils"
import type { Template } from "@/types/template"

const GROUPS = groupByCategory(
  LANDING_PLUGINS.filter(canStartWith)
    .map(pluginMeta)
    .filter((plugin): plugin is PluginMetadata => !!plugin),
  PLUGIN_CATEGORIES
)
const TEMPLATES = 3

/**
 * The first step of a new card: what goes on it. Each platform picked adds one of its sections
 * to the README at the side, and the editor opens with all of them there, asking for the user
 * and the key of the first. A template and the card of a repository are the other two ways in.
 */
export function StartCard({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  const t = useTranslations("dashboard.start")
  const text = usePluginText()
  const [picked, setPicked] = useState<string[]>([])
  const toggle = (plugin: string) =>
    setPicked((list) => (list.includes(plugin) ? list.filter((item) => item !== plugin) : [...list, plugin]))

  return (
    <div className="space-y-10">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        <div className="min-w-0">
          <Heading className="font-display text-[28px] leading-[1.15] md:text-[38px]">{t("title")}</Heading>
          <p className="mt-1.5 text-[16px] text-muted-foreground">{t("subtitle")}</p>

          <div className="mt-6 space-y-5">
            {GROUPS.map(({ category, plugins }) => (
              <fieldset key={category}>
                <legend className="mb-2 text-[14px] font-bold text-muted-foreground">
                  {text.categoryName(category)}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {plugins.map(({ name }) => {
                    const on = picked.includes(name)
                    const Icon = getPluginIcon(name)
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(name)}
                        className={cn(
                          "flex min-h-12 items-center gap-2.5 rounded-2xl border-2 bg-card py-1 pl-1.5 pr-3.5 text-[15px] font-extrabold transition-[border-color,transform,box-shadow] duration-150",
                          on ? "border-foreground shadow-ledge-sm" : "border-border hover:border-foreground"
                        )}
                      >
                        <span
                          className={cn(TILE, "h-9 w-9", on ? "stick bg-cyan-400" : CATEGORY_STYLE[category].sticker)}
                        >
                          {on ? (
                            <Check className="h-5 w-5" strokeWidth={3} />
                          ) : Icon ? (
                            <Icon className="h-[18px] w-[18px]" />
                          ) : null}
                        </span>
                        {text.pluginName(name)}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        <div className="lg:sticky lg:top-6">
          <Readme picked={picked} />
          {/* On a phone it follows the list, over the tab bar. */}
          <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-lg:z-20 max-lg:border-t-2 max-lg:border-foreground max-lg:bg-card max-lg:p-3 max-lg:pb-7 md:max-lg:bottom-0 md:max-lg:pb-3 lg:mt-4">
            <Link href={starterPath(picked)} className={cn(BUTTON_PRIMARY, "w-full")}>
              {picked.length > 0 ? t("build", { count: picked.length }) : t("blank")}
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
          </div>
        </div>
      </div>

      <OtherWays />
    </div>
  )
}

/** The README with a section of each platform picked, in the order they were. */
function Readme({ picked }: { picked: string[] }) {
  const t = useTranslations("dashboard.start")
  return (
    <div className={cn(STICKER, "hidden overflow-hidden lg:block")} aria-hidden>
      <p className="border-b-2 border-foreground px-4 py-2 font-mono text-[14px]">README.md</p>
      <div className="relative h-[min(56vh,520px)] overflow-hidden bg-paper p-3">
        {picked.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-foreground/40 text-center">
            <img
              src="/sora/sora_main.webp"
              alt=""
              width={144}
              height={144}
              className="hero-bob h-36 w-36 object-contain"
            />
            <p className="text-[17px] font-extrabold">{t("previewEmpty")}</p>
          </div>
        ) : (
          picked.flatMap((plugin) =>
            starterSections(plugin).map((section) => {
              const size = SECTION_PREVIEWS[plugin]?.[section]?.default
              return size ? (
                <img
                  key={`${plugin}/${section}`}
                  src={`/previews/${plugin}/default/${section}.svg`}
                  alt=""
                  width={size[0]}
                  height={size[1]}
                  className="stick mx-auto mb-1 block h-auto max-w-full"
                />
              ) : null
            })
          )
        )}
      </div>
    </div>
  )
}

function OtherWays() {
  const t = useTranslations("dashboard.start")
  const templates = usePublicTemplatesStore((state) => state.templates)
  const fetchPublic = usePublicTemplatesStore((state) => state.fetchPublic)
  useEffect(() => {
    void fetchPublic()
  }, [fetchPublic])

  return (
    <section>
      <h2 className="font-display text-[22px]">{t("otherWays")}</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {templates.slice(0, TEMPLATES).map((template) => (
          <li key={template.id}>
            <Link
              href={templateWizardHref(template.id)}
              className={cn(STICKER, STICKER_LIFT, "flex h-full flex-col overflow-hidden")}
            >
              <span className="block h-[150px] overflow-hidden border-b-2 border-foreground bg-paper p-3">
                <TemplatePicture template={template} />
              </span>
              <span className="flex items-center gap-2 px-4 py-3">
                <LayoutTemplate className="h-4 w-4 flex-none text-muted-foreground" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-[13px] text-muted-foreground">{t("template")}</span>
                  <span className="block truncate text-[16px] font-extrabold leading-tight">{template.name}</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
        <li>
          <Link
            href="/dashboard/new/repository"
            className={cn(STICKER, STICKER_LIFT, "flex h-full flex-col overflow-hidden")}
          >
            <span className="flex h-[150px] items-center overflow-hidden border-b-2 border-foreground bg-cat-repository p-3">
              <img
                src="/previews/github_repo/default/banner.svg"
                alt=""
                width={SECTION_PREVIEWS.github_repo?.banner?.default?.[0]}
                height={SECTION_PREVIEWS.github_repo?.banner?.default?.[1]}
                loading="lazy"
                className="mx-auto block h-auto max-w-full"
              />
            </span>
            <span className="flex items-center gap-2 px-4 py-3">
              <BookMarked className="h-4 w-4 flex-none text-muted-foreground" aria-hidden />
              <span className="min-w-0">
                <span className="block text-[13px] text-muted-foreground">{t("repositoryHint")}</span>
                <span className="block truncate text-[16px] font-extrabold leading-tight">{t("repository")}</span>
              </span>
            </span>
          </Link>
        </li>
      </ul>
    </section>
  )
}

/** The top of a template's card: its picture when it has one, or the examples of its sections. */
function TemplatePicture({ template }: { template: Template }) {
  if (template.preview)
    return <img src={template.preview} alt="" loading="lazy" className="mx-auto block h-auto max-w-full" />
  return (
    <>
      {templatePlugins(template)
        .flatMap(({ id, sections }) => sections.map((section) => ({ id, section })))
        .slice(0, 3)
        .map(({ id, section }) => {
          const sizes = SECTION_PREVIEWS[id]?.[section]
          const style = sizes?.[template.style] ? template.style : "default"
          const size = sizes?.[style]
          return size ? (
            <img
              key={`${id}/${section}`}
              src={`/previews/${id}/${style}/${section}.svg`}
              alt=""
              width={size[0]}
              height={size[1]}
              loading="lazy"
              className="mx-auto mb-1 block h-auto max-w-full"
            />
          ) : null
        })}
    </>
  )
}
