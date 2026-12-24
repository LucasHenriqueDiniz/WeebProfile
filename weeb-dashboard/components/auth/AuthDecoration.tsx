import type { ReactNode } from "react"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { STICKER, TILE } from "@/components/landing/sticker"
import { Header } from "@/components/layout/Header"
import { useTranslations } from "@/i18n/use-translations"
import { getPluginIcon } from "@/lib/plugin-icons"
import { parseStarter } from "@/lib/plugins/starter"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"

interface AuthDecorationProps {
  title: string
  subtitle?: string
  /** What Sora says next to the form. */
  says?: string
  /** The three steps of the home page, with this one, the first, marked. */
  steps?: boolean
  /** Where the person goes after: the platforms they picked on the way here are in it. */
  returnTo?: string | null
  children: ReactNode
}

/** /login and /signup: the site's bar, Sora and the form. The same page around two of Clerk's forms. */
export function AuthDecoration({ title, subtitle, says, steps, returnTo, children }: AuthDecorationProps) {
  const t = useTranslations("auth")
  const tSteps = useTranslations("landing.hero.film.steps")
  const { pluginName } = usePluginText()
  const picked = parseStarter(new URLSearchParams(returnTo?.split("?")[1]))

  return (
    <div className="desk flex min-h-dvh flex-col">
      <Header account={false} />
      <main className="mx-auto grid w-full max-w-[1000px] flex-1 content-center items-center justify-items-center gap-x-14 px-4 pb-12 pt-[88px] sm:px-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="hidden w-full max-w-[440px] lg:block">
          {says && (
            <p className="relative z-10 ml-6 w-fit max-w-[300px] rounded-2xl rounded-bl-sm border-2 border-foreground bg-card px-4 py-2.5 text-[17px] font-bold leading-snug shadow-ledge-sm">
              {says}
            </p>
          )}
          <img
            src="/sora/sora-welcome.webp"
            alt=""
            width={480}
            height={458}
            className={cn("hero-bob mx-auto h-auto", steps ? "-mb-3 w-[270px]" : "w-[340px]")}
          />
          {steps && (
            <ol className={cn(STICKER, "relative grid grid-cols-3 overflow-hidden")}>
              {(["1", "2", "3"] as const).map((step, index) => (
                <li
                  key={step}
                  aria-current={index === 0 ? "step" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1.5 px-2 py-3.5 text-center text-[14px] font-extrabold leading-tight",
                    index > 0 && "border-l-2 border-foreground",
                    index === 0 && "bg-cyan-300 text-[#14142b]"
                  )}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-current text-[14px]">
                    {step}
                  </span>
                  {tSteps(step)}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="w-full max-w-[440px]">
          <div className={cn(STICKER, "p-5 sm:p-8")}>
            <h1 className="font-display text-[28px] leading-[1.12] md:text-[32px]">{title}</h1>
            {subtitle && <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{subtitle}</p>}
            {picked.length > 0 && (
              <p className="mt-4 flex items-center gap-3 rounded-xl bg-muted p-2.5 pr-4 text-[15px] font-bold leading-snug">
                <span className="flex gap-1.5">
                  {picked.slice(0, 3).map((id) => {
                    const Icon = getPluginIcon(id)
                    const category = pluginMeta(id)?.category
                    return (
                      <span key={id} className={cn(TILE, "h-9 w-9", category && CATEGORY_STYLE[category].sticker)}>
                        {Icon ? <Icon className="h-5 w-5" aria-hidden /> : null}
                      </span>
                    )
                  })}
                </span>
                {t("picked", { platforms: picked.map(pluginName).join(", ") })}
              </p>
            )}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  )
}

/** A problem said inside the form's card. */
export function AuthNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border-2 border-foreground bg-amber-300 px-4 py-3 text-[15px] text-[#14142b]"
    >
      {children}
    </div>
  )
}

/** The form before Clerk draws it, as tall as it: the card does not grow when it comes. */
export function AuthFormShape({ fields = 1 }: { fields?: number }) {
  const bar = "rounded-xl bg-foreground/10"
  return (
    <div aria-hidden className="animate-pulse space-y-3">
      <div className={cn(bar, "h-12")} />
      <div className={cn(bar, "h-12")} />
      <div className="flex h-9 items-center gap-3">
        <div className="h-0.5 flex-1 bg-border" />
        <div className="h-3 w-6 rounded bg-foreground/10" />
        <div className="h-0.5 flex-1 bg-border" />
      </div>
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="space-y-2">
          <div className="h-4 w-20 rounded bg-foreground/10" />
          <div className={cn(bar, "h-12")} />
        </div>
      ))}
      <div className={cn(bar, "!mt-5 h-12")} />
    </div>
  )
}
