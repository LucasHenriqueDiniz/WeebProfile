"use client"

import { ArrowRight } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import type { Template } from "@/types/template"
import { LandingTemplateCard, LandingTemplateCardSkeleton } from "./LandingTemplateCard"
import { SectionHeading } from "./SectionHeading"
import { BUTTON_SECONDARY } from "./sticker"

interface TemplatesShowcaseProps {
  templates: Template[]
  loading?: boolean
}

// A seção nunca pode aparecer vazia: se a API pública não devolver templates (ambiente
// novo, erro, sem publicados ainda), mostramos combos curados com previews locais.
const FALLBACK_TEMPLATES: Template[] = [
  {
    id: "fallback-dev",
    name: "Developer Showcase",
    description: "GitHub activity, contribution calendar and featured repositories.",
    preview: "/previews/github/default/calendar.svg",
    platforms: ["GitHub"],
    style: "default",
    theme: "purple",
    size: "half",
    pluginsOrder: "github",
  },
  {
    id: "fallback-anime",
    name: "Anime & Music",
    description: "MyAnimeList statistics with your most played ListenBrainz artists.",
    preview: "/previews/myanimelist/default/statistics.svg",
    platforms: ["MyAnimeList", "ListenBrainz"],
    style: "default",
    theme: "pink",
    size: "half",
    pluginsOrder: "myanimelist,listenbrainz",
  },
  {
    id: "fallback-terminal",
    name: "Terminal Feed",
    description: "Contribution calendar and katas, terminal style.",
    preview: "/previews/github/terminal/isocalendar.svg",
    platforms: ["GitHub", "Codewars"],
    style: "terminal",
    theme: "default",
    size: "half",
    pluginsOrder: "github,codewars",
  },
]

export function TemplatesShowcase({ templates, loading = false }: TemplatesShowcaseProps) {
  const t = useTranslations("landing.templates")
  const usingFallback = !loading && templates.length === 0
  const visible = usingFallback ? FALLBACK_TEMPLATES : templates.slice(0, 3)

  return (
    <section id="templates" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-6 md:py-24">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading title={t("title")} subtitle={t("subtitle")} />
        <Link href="/templates" className={BUTTON_SECONDARY}>
          {t("explore")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      </div>
      <div className="mt-9 grid grid-cols-1 gap-x-6 gap-y-7 md:grid-cols-2 lg:grid-cols-3">
        {loading && templates.length === 0
          ? Array.from({ length: 3 }).map((_, i) => <LandingTemplateCardSkeleton key={i} />)
          : visible.map((template) => (
              <LandingTemplateCard
                key={template.id}
                template={template}
                href={usingFallback ? "/templates" : undefined}
              />
            ))}
      </div>
    </section>
  )
}
