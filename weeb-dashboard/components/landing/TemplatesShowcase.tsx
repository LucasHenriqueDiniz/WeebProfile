"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import type { Template } from "@/types/template"
import { SectionHeading } from "./SectionHeading"
import { BUTTON_SECONDARY } from "./sticker"
import { TemplatePack, TemplatePackSkeleton } from "./TemplatePack"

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
    preview: "",
    platforms: ["GitHub"],
    pluginsConfig: { github: { enabled: true, sections: ["profile", "top_repositories", "calendar"] } },
    style: "default",
    theme: "purple",
    size: "half",
    pluginsOrder: "github",
  },
  {
    id: "fallback-anime",
    name: "Anime & Music",
    description: "MyAnimeList statistics with your most played ListenBrainz artists.",
    preview: "",
    platforms: ["MyAnimeList", "ListenBrainz"],
    pluginsConfig: {
      myanimelist: { enabled: true, sections: ["statistics"] },
      listenbrainz: { enabled: true, sections: ["top_artists"] },
    },
    style: "default",
    theme: "pink",
    size: "half",
    pluginsOrder: "myanimelist,listenbrainz",
  },
  {
    id: "fallback-terminal",
    name: "Terminal Feed",
    description: "Contribution calendar and katas, terminal style.",
    preview: "",
    platforms: ["GitHub", "Codewars"],
    pluginsConfig: {
      github: { enabled: true, sections: ["isocalendar"] },
      codewars: { enabled: true, sections: ["completed_kata"] },
    },
    style: "terminal",
    theme: "default",
    size: "half",
    pluginsOrder: "github,codewars",
  },
]

/**
 * The templates as packs of stickers. One is open at a time, so that a closed one next to it
 * says there is something to open: the one under the pointer or, on a touch screen, the one in
 * the middle of it. With reduced motion all of them are open.
 */
export function TemplatesShowcase({ templates, loading = false }: TemplatesShowcaseProps) {
  const t = useTranslations("landing.templates")
  const usingFallback = !loading && templates.length === 0
  const visible = usingFallback ? FALLBACK_TEMPLATES : templates.slice(0, 3)
  const waiting = loading && templates.length === 0

  const list = useRef<HTMLUListElement>(null)
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    if (still || waiting || !list.current) return
    const packs = [...list.current.children]
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries.find((entry) => entry.isIntersecting)
        // On a wide screen the three come in together: the first opens, and the pointer takes over.
        if (seen) setOpen((now) => (window.innerWidth < 768 || now === null ? packs.indexOf(seen.target) : now))
      },
      { threshold: 0.7 }
    )
    packs.forEach((pack) => observer.observe(pack))
    return () => observer.disconnect()
  }, [still, waiting])

  return (
    <section id="templates" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-6 md:py-24">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading title={t("title")} subtitle={t("subtitle")} />
        <Link href="/templates" className={BUTTON_SECONDARY}>
          {t("explore")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      </div>
      {/* The room above is for the stickers of the open pack, which come out over its top. */}
      <ul
        ref={list}
        className="scrollbar-hide -mx-5 mt-2 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pt-11 max-md:pb-3 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-x-8 md:overflow-visible md:px-0"
      >
        {waiting
          ? Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className={PACK}>
                <TemplatePackSkeleton />
              </li>
            ))
          : visible.map((template, index) => (
              <li
                key={template.id}
                className={PACK}
                onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(index)}
                onFocus={() => setOpen(index)}
              >
                <TemplatePack
                  template={template}
                  href={usingFallback ? "/templates" : undefined}
                  open={still || open === index}
                />
              </li>
            ))}
      </ul>
    </section>
  )
}

const PACK = "w-[82%] max-w-[340px] flex-none snap-center md:w-auto md:max-w-none"
