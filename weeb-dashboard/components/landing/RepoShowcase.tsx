"use client"

import { useTranslations } from "@/i18n/use-translations"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { cn } from "@/lib/utils"
import { SectionHeading } from "./SectionHeading"
import { CHIP } from "./sticker"

/** Three of the banner's styles and the languages: what the Repository mode covers. */
const VISUALS = [
  ["banner", "banner_split"],
  ["banner_centered_gradient", "languages"],
] as const

export function RepoShowcase() {
  const t = useTranslations("landing.repos")
  const chips = [t("banner"), t("stats"), t("starGrowth"), t("languages"), t("topics")]

  return (
    <section id="repos" className="scroll-mt-16 border-y-2 border-foreground bg-cat-repository">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:px-6 md:py-24 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
        <div>
          <SectionHeading
            title={t("title")}
            subtitle={t.rich("subtitle", { mode: (c) => <b className="text-foreground">{c}</b> })}
          />
          <ul className="mt-6 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <li key={chip} className={cn(CHIP, "bg-card px-3 py-1 text-[14px]")}>
                {chip}
              </li>
            ))}
          </ul>
        </div>
        {/* Two staggered columns: a collage, not a grid. */}
        <div aria-hidden className="grid grid-cols-2 items-start gap-4 sm:gap-6">
          {VISUALS.map((column, index) => (
            <div key={index} className={cn("grid gap-4 sm:gap-6", index === 1 && "mt-8")}>
              {column.map((section) => {
                const size = SECTION_PREVIEWS.github_repo?.[section]?.default
                return (
                  <img
                    key={section}
                    src={`/previews/github_repo/default/${section}.svg`}
                    alt=""
                    width={size?.[0]}
                    height={size?.[1]}
                    loading="lazy"
                    className="h-auto w-full rounded-2xl border-2 border-foreground bg-paper shadow-ledge"
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
