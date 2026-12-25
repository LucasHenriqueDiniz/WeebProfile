import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { CardWall } from "@/components/auth/CardWall"
import { STICKER, TILE } from "@/components/landing/sticker"
import { Header } from "@/components/layout/Header"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { getPluginIcon } from "@/lib/plugin-icons"
import { parseStarter } from "@/lib/plugins/starter"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { withReturnTo } from "@/lib/return-to"
import { cn } from "@/lib/utils"

// A new tab: leaving this page would throw away what was typed in the form.
const legalLink = (href: string) =>
  function LegalLink(text: ReactNode) {
    return (
      <Link
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-link underline underline-offset-2"
      >
        {text}
      </Link>
    )
  }

/** The wall waits for the form this long. Past it there is none to wait for: Clerk did not come. */
const FORM_MS = 6000

/** Whether Clerk has drawn something that can be pressed or written in. */
function useFormDrawn(form: RefObject<HTMLElement | null>): boolean {
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    const element = form.current
    if (!element || drawn) return
    const look = () => element.querySelector("button[class*='cl-'], input[class*='cl-']") && setDrawn(true)
    look()
    const observer = new MutationObserver(look)
    observer.observe(element, { childList: true, subtree: true })
    const timer = setTimeout(() => setDrawn(true), FORM_MS)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [form, drawn])
  return drawn
}

interface AuthDecorationProps {
  /** Without one the form says its own. */
  title?: string
  subtitle?: string
  /** What Sora says over the form. */
  says?: string
  /** Which of the two ways in this is. Without one there is no form to change to. */
  way?: "login" | "signup"
  /** Where the person goes after: the platforms they picked on the way here are in it. */
  returnTo?: string | null
  children: ReactNode
}

/**
 * /login and /signup: the wall of cards and the form, on the desk of the public pages. On a phone the
 * wall is a strip over the form, low enough for the way in to be there without scrolling.
 */
export function AuthDecoration({ title, subtitle, says, way, returnTo = null, children }: AuthDecorationProps) {
  const t = useTranslations("auth")
  const tNav = useTranslations("landing.nav")
  const { pluginName } = usePluginText()
  const picked = parseStarter(new URLSearchParams(returnTo?.split("?")[1]))
  const form = useRef<HTMLDivElement>(null)
  const drawn = useFormDrawn(form)

  return (
    <div className="desk min-h-dvh pt-16">
      <Header account={false} />
      <CardWall
        start={drawn}
        className="relative h-[154px] border-b-2 border-foreground lg:fixed lg:bottom-0 lg:left-0 lg:right-[500px] lg:top-16 lg:h-auto lg:border-b-0 xl:right-[540px]"
      />
      <main className="relative mx-auto -mt-4 w-full max-w-[496px] px-3 pb-10 lg:mx-0 lg:ml-auto lg:mt-0 lg:flex lg:min-h-[calc(100dvh-64px)] lg:max-w-none lg:w-[500px] lg:flex-col lg:justify-center lg:py-2.5 lg:pl-5 lg:pr-8 xl:w-[540px] xl:pr-14">
        {/* On a phone she looks out between two cards of the strip, which always stop at the same places. */}
        <div className="pointer-events-none absolute -top-[56px] left-[calc(205px-(100vw-min(100vw,496px))/2)] sm:left-[calc(439px-(100vw-min(100vw,496px))/2)] lg:pointer-events-auto lg:static lg:flex lg:h-[84px] lg:items-end lg:justify-end lg:gap-3">
          {says && (
            <p className="show-pop mb-6 hidden rounded-2xl rounded-br-sm border-2 border-foreground bg-card px-4 py-2 text-[16px] font-bold leading-snug shadow-ledge-sm lg:block">
              {says}
            </p>
          )}
          <img
            src="/sora/sora_main-384.webp"
            alt=""
            width={384}
            height={382}
            fetchPriority="high"
            className="hero-bob h-auto w-[72px] flex-none lg:-mb-6 lg:mr-3 lg:w-[112px]"
          />
        </div>

        <div className={cn(STICKER, "relative z-10")}>
          {way && (
            <nav className="grid grid-cols-2 divide-x-2 divide-foreground border-b-2 border-foreground">
              {(["login", "signup"] as const).map((one) => (
                <Link
                  key={one}
                  href={withReturnTo(`/${one}`, returnTo)}
                  aria-current={one === way ? "page" : undefined}
                  className={cn(
                    "flex min-h-[52px] items-center justify-center px-3 text-[16px] font-extrabold transition-colors",
                    one === "login" ? "rounded-tl-[17px]" : "rounded-tr-[17px]",
                    one === way
                      ? "bg-cyan-300 text-[#14142b]"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {tNav(one === "login" ? "signIn" : "cta")}
                </Link>
              ))}
            </nav>
          )}
          <div className="p-4 pt-5 sm:p-7 sm:pt-6">
            {title && <h1 className="font-display text-[28px] leading-[1.12] md:text-[32px]">{title}</h1>}
            {subtitle && <p className="mt-1.5 text-[16px] leading-normal text-muted-foreground">{subtitle}</p>}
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
            <div ref={form} className={cn(title && "mt-5")}>
              {children}
            </div>
            <p className="mt-5 text-[14px] leading-relaxed text-muted-foreground">
              {t.rich("legal", { terms: legalLink("/terms"), privacy: legalLink("/privacy") })}
            </p>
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
