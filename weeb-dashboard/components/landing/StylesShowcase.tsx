"use client"

import { useState } from "react"
import { BarChart3, Check, SquareTerminal, Sparkles } from "lucide-react"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { SectionHeading } from "./SectionHeading"
import { SEGMENTED, segment } from "./sticker"

type StyleId = "default" | "terminal"

/**
 * One section in its two skins: the visitor flips the style and the same card (GitHub's
 * isometric calendar) changes with a crossfade, in a README frame like the hero's. It is a
 * card anyone can make for free: Last.fm, shown here before, needs a paid account.
 */
export function StylesShowcase() {
  const t = useTranslations("landing.styles")
  const [active, setActive] = useState<StyleId>("default")

  const options: Array<{ id: StyleId; icon: typeof BarChart3; label: string; note: string }> = [
    { id: "default", icon: BarChart3, label: "default", note: t("graphic") },
    { id: "terminal", icon: SquareTerminal, label: "terminal", note: t("mono") },
  ]

  return (
    <section id="styles" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 md:py-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
          <div>
            <SectionHeading title={t("title")} subtitle={t("subtitle")} />

            <div className={cn(SEGMENTED, "mt-6")} role="group" aria-label={t("title")}>
              {options.map((option) => {
                const Icon = option.icon
                const isActive = active === option.id
                return (
                  <button
                    type="button"
                    key={option.id}
                    aria-pressed={isActive}
                    onClick={() => setActive(option.id)}
                    className={segment(isActive)}
                  >
                    <Icon className="h-4 w-4" />
                    {option.label}
                    <span className="hidden text-[13px] font-medium opacity-80 sm:inline">{option.note}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-6 flex flex-col gap-2.5 text-[16px]">
              {[t("check1"), t("check2"), t("check3")].map((text) => (
                <span key={text} className="flex items-center gap-2">
                  <Check className="h-4 w-4 flex-shrink-0 text-foreground" strokeWidth={3} />
                  {text}
                </span>
              ))}
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border-2 border-dashed border-foreground/50 px-4 py-3">
              <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-foreground" />
              <p className="text-[14px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-foreground">{t("soonTitle")}.</span> {t("soonBody")}
              </p>
            </div>
          </div>

          <div
            aria-hidden
            className="mx-auto w-full max-w-[460px] overflow-hidden rounded-[20px] border-2 border-foreground bg-paper shadow-ledge"
          >
            <div className="flex items-center gap-2 border-b-2 border-foreground bg-card px-4 py-2.5 font-mono text-[14px] font-medium text-foreground">
              README.md
              <span className="ml-auto rounded-full bg-muted px-2.5 text-[13px]">{active}</span>
            </div>
            <div className="grid p-2">
              {options.map((option) => (
                <img
                  key={option.id}
                  src={`/previews/github/${option.id}/isocalendar.svg`}
                  alt=""
                  loading="lazy"
                  className={cn(
                    "col-start-1 row-start-1 max-w-full self-start justify-self-center transition-opacity duration-500",
                    active === option.id ? "opacity-100" : "pointer-events-none opacity-0"
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
