"use client"

import { useState } from "react"
import { Pause, Play, RotateCcw, X } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { useTranslations } from "@/i18n/use-translations"
import type { Step } from "@/lib/landing/film"
import type { LiveCardId } from "@/lib/landing/live-cards"
import { starterPath } from "@/lib/plugins/starter"
import { withReturnTo } from "@/lib/return-to"
import { cn } from "@/lib/utils"
import { FlyingSticker } from "./hero/FlyingSticker"
import { HeroChecks, HeroCopy, PublicCardForm } from "./hero/HeroCopy"
import { platformName } from "./hero/platforms"
import { AccountScene, EditorScene, GithubScene, SampleScene } from "./hero/scenes"
import { useFilm } from "./hero/useFilm"
import { usePublicCard } from "./hero/usePublicCard"
import { STICKER } from "./sticker"

const PICKS: readonly LiveCardId[] = ["github", "myanimelist", "duolingo"]
const STEPS: readonly Step[] = [1, 2, 3]

/**
 * The top of the home: what the product is and the way in on the left, and on the right a short
 * film of using it. It is not a second editor (the panel is the place to build a card, and it
 * takes an account): whatever is pressed in it leads to signing up, and a plugin pressed there is
 * on the card when the editor opens. The one thing that answers here is the username, with a
 * sample of the visitor's own card.
 */
export function LandingHero() {
  const t = useTranslations("landing.hero")
  const tPreview = useTranslations("landing.preview")
  const { user } = useAuth()
  const film = useFilm(PICKS, PICKS.slice(0, 2))
  const card = usePublicCard()
  const [over, setOver] = useState<string | null>(null)
  const { state } = card
  const mine = state.status === "ready" ? state : null
  const { beat } = film

  const signup = (path: string | null) => (user ? (path ?? "/dashboard/new") : withReturnTo("/signup", path))
  const hrefFor = (id?: LiveCardId) => signup(id ? starterPath([id]) : null)

  const says =
    state.status === "loading"
      ? t("sora.loading")
      : mine
        ? t("sora.ready", { username: mine.request.username })
        : over
          ? t(user ? "film.overUser" : "film.over", { platform: platformName(over) })
          : t(`film.says.${beat.line}`)

  // Whoever is about to press a plugin has it stand still, and is told where it leads.
  const point = (target: EventTarget | null) => {
    const id = target instanceof Element ? target.closest<HTMLElement>("[data-platform]")?.dataset.platform : undefined
    setOver(id ?? null)
    film.hold(!!id)
  }

  const Control = film.ended ? RotateCcw : film.playing ? Pause : Play
  const control = t(film.ended ? "film.replay" : film.playing ? "film.pause" : "film.play")

  return (
    <section id="top" className="desk border-b-2 border-foreground">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-3 px-5 pb-12 pt-[84px] sm:px-6 lg:grid-cols-[minmax(0,1fr)_640px] lg:grid-rows-[auto_1fr] lg:gap-y-7 lg:pb-10 lg:pt-[74px]">
        <div className="lg:pt-[76px]">
          <HeroCopy href={card.saveHref ?? undefined} titleClassName="text-[29px] sm:text-[48px]" />
        </div>

        <div
          ref={film.stage}
          role="group"
          aria-label={t("film.label")}
          onPointerOver={(event) => event.pointerType === "mouse" && point(event.target)}
          onPointerLeave={() => point(null)}
          onFocus={(event) => event.target.matches(":focus-visible") && point(event.target)}
          onBlur={() => point(null)}
          className="relative lg:row-span-2"
        >
          <div className="flex h-[76px] items-end justify-end gap-2 pl-4 lg:h-[88px]">
            <p
              key={says}
              className="show-pop relative mb-3 rounded-2xl rounded-br-sm border-2 border-foreground bg-card px-3.5 py-2 text-[15px] font-bold leading-snug shadow-ledge-sm md:text-[16px] lg:mb-5"
            >
              {says}
            </p>
            {film.cards && !mine && (
              <button
                type="button"
                onClick={film.press}
                aria-label={control}
                title={control}
                className="mb-3 flex h-11 w-11 flex-none items-center justify-center rounded-xl border-2 border-foreground bg-card transition-colors hover:bg-accent motion-reduce:hidden lg:mb-5"
              >
                <Control className="h-[18px] w-[18px]" aria-hidden />
              </button>
            )}
            <img
              src="/sora/sora_main-384.webp"
              alt={t("soraAlt")}
              width={384}
              height={382}
              fetchPriority="high"
              className="hero-bob -mb-7 mr-2 w-[104px] flex-none lg:w-[116px]"
            />
          </div>

          <div className={cn(STICKER, "relative z-10")}>
            <ol className="grid grid-cols-3 divide-x-2 divide-foreground border-b-2 border-foreground">
              {STEPS.map((step) => {
                const on = beat.step === step
                return (
                  <li key={step}>
                    <button
                      type="button"
                      aria-current={on ? "step" : undefined}
                      onClick={() => {
                        card.clear()
                        film.goTo(step)
                      }}
                      className={cn(
                        "flex h-full w-full items-center gap-2 px-2 py-2 text-left text-[13px] font-extrabold leading-tight transition-colors max-sm:flex-col max-sm:gap-1 max-sm:text-center sm:min-h-[52px] sm:px-3.5 sm:text-[15px]",
                        step === 1 && "rounded-tl-[17px]",
                        step === 3 && "rounded-tr-[17px]",
                        on ? "bg-cyan-300 text-[#14142b]" : "hover:bg-accent"
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "flex h-7 w-7 flex-none items-center justify-center rounded-full border-2 font-display text-[13px]",
                          on ? "border-[#14142b] bg-white" : "border-foreground"
                        )}
                      >
                        {step}
                      </span>
                      {t(`film.steps.${step}`)}
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="relative h-[540px] overflow-hidden rounded-b-[17px]">
              <div
                inert={!!mine}
                className={cn("absolute inset-0", state.status === "loading" && "animate-pulse opacity-50")}
              >
                <AccountScene film={film} href={hrefFor()} />
                <EditorScene film={film} hrefFor={hrefFor} />
                <GithubScene film={film} />
              </div>
              {mine && card.saveHref && (
                <SampleScene
                  name={mine.request.username}
                  src={mine.src}
                  alt={tPreview("alt", {
                    platform: platformName(mine.request.plugin),
                    username: mine.request.username,
                  })}
                  href={card.saveHref}
                  onClose={card.clear}
                  close={<X className="h-5 w-5" aria-hidden />}
                />
              )}
            </div>
          </div>

          {beat.flying && !mine && <FlyingSticker key={beat.flying} id={beat.flying} stage={film.stage} />}
          <Pointer film={film} />
        </div>

        <div className="mt-4 lg:mt-0 lg:self-start">
          <div className="max-w-[440px]">
            <p className="mb-2 text-[15px] font-bold">{t("sample.title")}</p>
            <PublicCardForm card={card} onUse={film.pause} />
          </div>
          <HeroChecks className="mt-6 grid gap-1.5" />
        </div>
      </div>
    </section>
  )
}

/** The hand of the film, with whose it is: what it does is what the visitor will do. */
function Pointer({ film }: { film: ReturnType<typeof useFilm> }) {
  const t = useTranslations("landing.hero.film")
  return (
    <div
      ref={film.pointer}
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-30 opacity-0 transition-[transform,opacity]"
      style={{ transitionTimingFunction: "cubic-bezier(0.45, 0, 0.2, 1)" }}
    >
      <div className="origin-top-left">
        <svg width="34" height="38" viewBox="0 0 34 38" className="drop-shadow-[0_3px_0_#14142b]">
          <path
            d="M4 3.5 29 18.2 17.6 21l-6.1 10.4z"
            fill="#fff"
            stroke="#14142b"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute left-7 top-7 whitespace-nowrap rounded-full bg-[#14142b] px-2.5 py-0.5 text-[13px] font-extrabold text-white ring-2 ring-white">
          {t("you")}
        </span>
      </div>
    </div>
  )
}
