import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react"
import { Check, ChevronRight, RefreshCw, Search } from "lucide-react"
import { FaGithub } from "react-icons/fa"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { GITHUB_PAGE } from "@/components/preview/GithubPage"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import type { LiveCardId } from "@/lib/landing/live-cards"
import { getPluginIcon } from "@/lib/plugin-icons"
import { useCardTitle } from "@/lib/plugins/card-title"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme-store"
import { BUTTON_PRIMARY_SM, TILE } from "../sticker"
import { LiveCard } from "./LiveCard"
import { platformName, stickerColour } from "./platforms"
import type { Film } from "./useFilm"

/** The plugins listed in the small editor: those with a drawn example, the film's first. */
const LISTED: readonly LiveCardId[] = ["github", "myanimelist", "duolingo", "listenbrainz", "steam", "chess"]
const TOTAL = Object.keys(PLUGINS_METADATA).length
const LINE = "https://weebprofile-dashboard.pages.dev/svg/sora.svg"

/** One place of the film. The others stay laid out underneath, so nothing jumps when it changes. */
function Place({ on, className, children }: { on: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      inert={!on}
      className={cn(
        "absolute inset-0 transition-[opacity,transform,visibility] duration-300 ease-out",
        on ? "visible opacity-100" : "invisible translate-y-3 opacity-0",
        className
      )}
    >
      {children}
    </div>
  )
}

/** 1. The account comes first. */
export function AccountScene({ film, href }: { film: Film; href: string }) {
  const t = useTranslations("landing.hero.film")
  const { beat } = film
  return (
    <Place on={beat.scene === "account"} className="desk-soft flex items-center justify-center p-5">
      <div className="w-full max-w-[350px] rounded-[20px] border-2 border-foreground bg-card px-6 pb-7 pt-6 text-center">
        <img
          src="/sora/sora-head.webp"
          alt=""
          width={72}
          height={72}
          className="mx-auto h-[72px] w-[72px] object-contain"
        />
        <p className="mt-3 font-display text-[23px] leading-tight sm:text-[26px]">{t("account.title")}</p>
        <Link
          href={href}
          data-spot="signup"
          className="mt-5 flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-[#14142b] px-4 text-[16px] font-extrabold text-white dark:bg-white dark:text-[#14142b]"
        >
          {beat.signingIn ? (
            <span
              aria-hidden
              className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
          ) : (
            <FaGithub className="h-5 w-5" aria-hidden />
          )}
          {t("account.github")}
        </Link>
        <p className="mt-3 text-[14px] font-medium text-muted-foreground">{t("account.others")}</p>
      </div>
    </Place>
  )
}

/**
 * 2. The panel's editor, as it is (components/wizard), in small: the list of plugins, the card
 * drawing itself in the README, and saving. A plugin here is a link: it leads to the account
 * and from there to the editor with that plugin already on the card.
 */
export function EditorScene({ film, hrefFor }: { film: Film; hrefFor: (id?: LiveCardId) => string }) {
  const t = useTranslations("landing.hero")
  const tEditor = useTranslations("wizard.editor")
  const tShell = useTranslations("wizard.shell")
  const tFooter = useTranslations("wizard.footer")
  const { listPlugins } = useCardTitle()
  const { beat, cast, cards } = film
  const picked = cast.slice(0, beat.picked)
  const drawn = cast.slice(0, beat.drawn)

  return (
    <Place on={beat.scene === "editor"} className="flex flex-col bg-card">
      <div className="relative z-20 flex h-[58px] flex-none items-center gap-3 border-b-2 border-foreground bg-card pl-4 pr-2.5">
        <p className="min-w-0 flex-1 truncate font-display text-[16px] sm:text-[18px]">
          {picked.length > 0 ? listPlugins([...picked]) : tShell("newSvg")}
        </p>
        <Link href={hrefFor()} data-spot="save" className={BUTTON_PRIMARY_SM}>
          {beat.saving ? (
            <span
              aria-hidden
              className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
          ) : (
            <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
          )}
          {tFooter(beat.saving ? "generating" : "createSvg")}
        </Link>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[172px_minmax(0,1fr)] sm:grid-cols-[262px_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)]">
        <div className="row-start-2 flex min-h-0 flex-col sm:row-start-1 sm:border-r-2 sm:border-foreground">
          <p
            aria-hidden
            className="flex h-10 flex-none items-stretch gap-5 border-b-2 border-foreground px-4 text-[14px] font-extrabold sm:h-11"
          >
            <span className="relative flex items-center after:absolute after:inset-x-0 after:bottom-0 after:h-1.5 after:rounded-t-full after:bg-pink-400">
              {tEditor("tabs.add")}
            </span>
            <span className="flex items-center text-muted-foreground">{tEditor("tabs.style")}</span>
          </p>
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 bg-background p-2.5">
            <p
              aria-hidden
              className="hidden h-10 flex-none items-center gap-2 rounded-xl border-2 border-foreground bg-card px-3 text-[14px] text-muted-foreground sm:flex"
            >
              <Search className="h-4 w-4 flex-none" />
              <span className="truncate">{t("film.search")}</span>
            </p>
            <ul className="grid gap-1.5">
              {LISTED.map((id, index) => {
                const Icon = getPluginIcon(id)
                const on = picked.includes(id)
                const total = pluginMeta(id)?.sections.length ?? 0
                return (
                  <li key={id} className={cn(index > 2 && "max-sm:hidden")}>
                    <Link
                      href={hrefFor(id)}
                      data-spot={id}
                      data-platform={id}
                      aria-label={t("film.startWith", { platform: platformName(id) })}
                      className={cn(
                        "flex h-[50px] items-center gap-2.5 rounded-xl border-2 bg-card pl-1.5 pr-1.5 transition-colors hover:border-foreground",
                        on ? "border-foreground" : "border-border"
                      )}
                    >
                      <span data-tile className={cn(TILE, "h-9 w-9 rounded-[10px]", stickerColour(id))}>
                        {Icon && <Icon className="h-[18px] w-[18px]" />}
                      </span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-[14px] font-extrabold">{platformName(id)}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {on ? tEditor("rowOnCard", { count: 1, total }) : tEditor("sectionCount", { count: total })}
                        </span>
                      </span>
                      {on && (
                        <span
                          aria-hidden
                          className="show-pop flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-cyan-400 text-[13px] font-extrabold text-[#14142b]"
                        >
                          1
                        </span>
                      )}
                      <ChevronRight aria-hidden className="h-4 w-4 flex-none text-muted-foreground" />
                    </Link>
                  </li>
                )
              })}
            </ul>
            <Link
              href="/plugins"
              aria-label={t("film.moreLabel")}
              className="flex min-h-9 items-center justify-center text-[14px] font-extrabold text-link underline decoration-2 underline-offset-4"
            >
              {t("film.more", { count: TOTAL - LISTED.length })}
            </Link>
          </div>
        </div>

        <div className="row-start-1 flex min-h-0 min-w-0 flex-col max-sm:border-b-2 max-sm:border-foreground">
          <p className="hidden h-11 flex-none items-center border-b-2 border-foreground px-4 font-mono text-[14px] font-medium sm:flex">
            README.md
          </p>
          <Paper count={beat.drawn} coming={beat.picked > beat.drawn}>
            {cards && drawn.map((id) => <LiveCard key={id} card={cards[id]} draw={!film.still} />)}
          </Paper>
        </div>
      </div>

      {/* The card exists, so it has a line: it comes out from under the button that saved it. */}
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-[58px] z-10 border-b-2 border-foreground bg-[#14142b] p-4 text-white transition-transform duration-300 ease-out sm:p-5",
          beat.saved ? "translate-y-0" : "-translate-y-full"
        )}
      >
        <p className="flex items-center gap-2 text-[16px] font-extrabold">
          <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-emerald-300 text-[#14142b]">
            <Check className="h-4 w-4" strokeWidth={3.5} />
          </span>
          {t("film.saved")}
        </p>
        <code className="mt-3 block truncate rounded-xl bg-white/10 px-3 py-2.5 text-[14px]">
          <CodeLine />
        </code>
      </div>
    </Place>
  )
}

/** The README page with the card growing on it; it scrolls to what has just been put there. */
function Paper({ count, coming, children }: { count: number; coming: boolean; children: ReactNode }) {
  const tEditor = useTranslations("wizard.editor")
  const area = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!area.current || !paper.current) return
    const settle = () => {
      const over = paper.current!.offsetHeight + 24 - area.current!.clientHeight
      paper.current!.style.transform = `translateY(${-Math.max(0, over)}px)`
    }
    settle()
    // Each card sets its height once it knows the width it has.
    const observer = new ResizeObserver(settle)
    observer.observe(paper.current)
    observer.observe(area.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={area} className="desk-soft relative min-h-0 flex-1 overflow-hidden p-3">
      <div
        ref={paper}
        className={cn(
          "bg-paper rounded-2xl border-2 p-3 transition-transform duration-500 ease-out",
          count > 0 || coming ? "border-foreground" : "border-dashed border-foreground/40"
        )}
      >
        {count === 0 && (
          <p className="flex h-[120px] items-center justify-center text-center text-[15px] font-bold text-muted-foreground">
            {coming ? null : tEditor("stageEmpty")}
          </p>
        )}
        <div className="grid gap-2">{children}</div>
      </div>
      {/* Where the next sticker lands: the middle of what is seen of the page. */}
      <span data-next aria-hidden className={cn("absolute left-1/2 h-0 w-0", count === 0 ? "top-20" : "bottom-24")} />
    </div>
  )
}

function CodeLine() {
  const t = useTranslations("landing.hero.film")
  return (
    <>
      ![<span className="text-cyan-300">{t("alt")}</span>]({LINE})
    </>
  )
}

/**
 * 3. The person's page on GitHub, in GitHub's own colours: the line goes in the README, and the
 * card is there. Its words are GitHub's, which has no other language.
 */
export function GithubScene({ film }: { film: Film }) {
  const t = useTranslations("landing.hero.film")
  const dark = useThemeStore((state) => state.resolvedTheme) === "dark"
  const { beat, cast, cards } = film
  const line = "border-[#d1d9e0] dark:border-[#3d444d]"

  return (
    <Place on={beat.scene === "github"} className="flex flex-col text-[#1f2328] dark:text-[#f0f6fc]">
      <div className={cn("absolute inset-0 -z-10")} style={{ background: GITHUB_PAGE[dark ? "dark" : "light"] }} />
      <p
        className={cn(
          "flex h-10 flex-none items-center gap-2.5 border-b bg-[#f6f8fa] px-4 text-[14px] font-bold dark:bg-[#010409]",
          line
        )}
      >
        <FaGithub className="h-6 w-6" aria-hidden />
        github.com/sora
      </p>
      <div className="grid min-h-0 flex-1 content-start gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_292px] sm:gap-5 sm:pl-7">
        <div className="flex items-center gap-3 sm:block sm:pt-1">
          <span
            className={cn(
              "flex h-12 w-12 flex-none items-end justify-center overflow-hidden rounded-full border bg-cyan-200 sm:h-[190px] sm:w-[190px]",
              line
            )}
          >
            <img src="/sora/sora_main-384.webp" alt="" width={384} height={382} className="w-[92%]" />
          </span>
          <p className="min-w-0 flex-1 leading-tight sm:mt-4">
            <span className="block text-[18px] font-bold sm:text-[24px]">Sora</span>
            <span className="block text-[15px] text-[#59636e] dark:text-[#9198a1] sm:text-[18px]">sora</span>
          </p>
          <span
            className={cn(
              "flex h-9 items-center justify-center rounded-md border bg-[#f6f8fa] px-4 text-[14px] font-bold dark:bg-[#212830] sm:mt-4 sm:max-w-[230px]",
              line
            )}
          >
            Follow
          </span>
        </div>

        <div className={cn("relative rounded-md border", line)}>
          <div className={cn("flex h-10 items-center gap-2 border-b pl-3 pr-1.5", line)}>
            <span className="whitespace-nowrap font-mono text-[13px] font-medium">README.md</span>
            {beat.live ? (
              <span className="show-pop ml-auto flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-300 px-2.5 py-0.5 text-[13px] font-extrabold text-[#14142b]">
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                {t("fresh")}
              </span>
            ) : (
              <span
                data-spot="commit"
                className="ml-auto flex h-8 items-center rounded-md bg-[#1f883d] px-3 text-[13px] font-bold text-white"
              >
                Commit
              </span>
            )}
          </div>
          {beat.live ? (
            <div data-readme className="grid gap-2 p-2.5">
              {cards && cast.map((id) => <LiveCard key={id} card={cards[id]} draw={!film.still} />)}
            </div>
          ) : (
            <div className="p-3 font-mono text-[14px] leading-relaxed">
              <p className="text-[#59636e] dark:text-[#9198a1]"># Sora</p>
              {beat.scene === "github" && (
                <p className="show-pop mt-2 rounded-md bg-[#14142b] break-all px-2.5 py-2 text-white">
                  <CodeLine />
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </Place>
  )
}

/** What the visitor typed, drawn from their public data: a sample, and it says so. */
export function SampleScene({
  name,
  src,
  alt,
  href,
  onClose,
  close,
}: {
  name: string
  src: string
  alt: string
  href: string
  onClose: () => void
  close: ReactNode
}) {
  const t = useTranslations("landing.hero.sample")
  const ref = useRef<HTMLDivElement>(null)
  // On a phone the field is under the screen, and what it brings would be out of sight.
  useEffect(() => {
    if (ref.current && ref.current.getBoundingClientRect().top < 64) ref.current.scrollIntoView({ block: "start" })
  }, [])
  return (
    <div ref={ref} className="absolute inset-0 z-10 flex scroll-mt-20 flex-col bg-card">
      <div className="flex h-[58px] flex-none items-center gap-3 border-b-2 border-foreground pl-4 pr-1.5">
        <span className="truncate font-mono text-[14px] font-medium">{name} / README.md</span>
        <span className="ml-auto flex-none rounded-full bg-amber-300 px-2.5 py-0.5 text-[13px] font-extrabold text-[#14142b]">
          {t("tag")}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          title={t("close")}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-xl hover:bg-accent"
        >
          {close}
        </button>
      </div>
      <div className="bg-paper min-h-0 flex-1 overflow-y-auto p-4">
        <img src={src} alt={alt} className="stick mx-auto block max-w-full" />
      </div>
      <div className="flex flex-none flex-wrap items-center justify-between gap-3 border-t-2 border-foreground p-3 pl-4">
        <p className="text-[15px] font-bold">{t("next")}</p>
        <a href={href} className={cn(BUTTON_PRIMARY_SM, "bg-card text-foreground max-sm:w-full")}>
          {t("create")}
        </a>
      </div>
    </div>
  )
}
