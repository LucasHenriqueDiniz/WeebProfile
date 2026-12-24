"use client"

import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { Marker, SectionHeading } from "./SectionHeading"
import { CHIP } from "./sticker"

interface Step {
  tag: string
  title: string
  body: string
}

const PAGES = ["bg-cat-coding", "bg-cat-music", "bg-cat-repository", "bg-cat-anime"]

/** The steps as a comic strip: one frame cut in four, read left to right. */
export function HowItWorks() {
  const t = useTranslations("landing.how")
  const steps = (t.raw("steps") as Step[]) ?? []

  return (
    <section className="border-y-2 border-foreground bg-card">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 md:py-24">
        <SectionHeading
          title={
            <>
              {t("title")} <Marker>{t("titleHighlight")}</Marker>
            </>
          }
          subtitle={t("subtitle")}
        />
        <ol className="mt-9 grid gap-0.5 overflow-hidden rounded-[22px] border-2 border-foreground bg-foreground sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className={cn("flex flex-col p-5", PAGES[index % PAGES.length])}>
              <span aria-hidden className="font-display text-[44px] leading-none">
                {index + 1}
              </span>
              <h3 className="mt-3 font-body text-[19px] font-extrabold leading-tight">{step.title}</h3>
              <p className="mt-1.5 flex-1 text-[15px] leading-relaxed">{step.body}</p>
              <span className={cn(CHIP, "mt-4 self-start bg-card")}>{step.tag}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
