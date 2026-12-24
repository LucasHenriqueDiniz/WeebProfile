"use client"

import { ArrowRight, Check } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { MAX_SVGS_FREE_TIER } from "@/lib/config/plan"
import { cn } from "@/lib/utils"
import { Marker } from "./SectionHeading"
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from "./sticker"

const GITHUB_REPO_URL = "https://github.com/LucasHenriqueDiniz/WeebProfile"

/** The page closes the way it opens: the dotted desk and Sora. */
export function FinalCTA() {
  const t = useTranslations("landing.cta")
  const tHero = useTranslations("landing.hero")
  const { user } = useAuth()

  return (
    <section id="cta" className="desk border-t-2 border-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-x-12 gap-y-6 px-5 py-16 sm:px-6 md:flex-row md:items-center md:py-20">
        <img
          src="/sora/sora_main.webp"
          alt={tHero("soraAlt")}
          width={751}
          height={748}
          loading="lazy"
          className="hero-bob h-auto w-[170px] flex-none md:w-[250px]"
        />
        <div>
          <h2 className="max-w-[640px] font-display text-[34px] leading-[1.14] md:text-[52px]">
            {t("title")} <Marker>{t("titleHighlight")}</Marker>?
          </h2>
          <p className="mt-4 text-[18px] font-medium leading-relaxed">{t("subtitle", { max: MAX_SVGS_FREE_TIER })}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={user ? "/dashboard/new" : "/signup"} className={BUTTON_PRIMARY}>
              {user ? tHero("ctaUser") : t("primary")}
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className={cn(BUTTON_SECONDARY)}>
              {t("secondary")}
            </a>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-bold">
            {[tHero("check1", { max: MAX_SVGS_FREE_TIER }), tHero("check2"), tHero("check3")].map((text) => (
              <li key={text} className="flex items-center gap-1.5">
                <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
