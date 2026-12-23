import { useState } from "react"
import { Check } from "lucide-react"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { LIVE_CARDS, type LiveCardId } from "@/lib/landing/live-cards"
import { getPluginIcon } from "@/lib/plugin-icons"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"
import { isPreviewPlugin, type PreviewPluginId } from "@/lib/preview/public-preview"
import { cn } from "@/lib/utils"
import { STICKER } from "../sticker"
import { HeroChecks, HeroCopy, PublicCardForm } from "./HeroCopy"
import { LiveCard } from "./LiveCard"
import { CodeBar, FlyingSticker, Pin, ReadmeBar, ShowCursor, SoraSays } from "./ShowParts"
import { useHeroShow, type SlotKind } from "./useHeroShow"
import { platformName, usePublicCard } from "./usePublicCard"

// Two columns with a card of each size; a phone shows the first.
const SLOTS: readonly SlotKind[] = ["tall", "short", "tall", "short"]
const SCRIPT: readonly LiveCardId[] = ["github", "duolingo", "listenbrainz", "myanimelist"]
const OTHERS = Object.keys(PLUGINS_METADATA).length - LIVE_CARDS.length

const stickerColour = (id: LiveCardId) => {
  const category = pluginMeta(id)?.category
  return category ? CATEGORY_STYLE[category].sticker : "bg-muted"
}

/**
 * The hero, first version: the words on the left and, on the right, the three things there are
 * to do, one under the other as they happen: press a plugin, see its card in the README, copy
 * the line. The show does them (useHeroShow) until the visitor does.
 */
export function HeroReadme() {
  const t = useTranslations("landing.hero")
  const tPreview = useTranslations("landing.preview")
  const show = useHeroShow(SLOTS, SCRIPT)
  // The platform of the username field: the last one pressed that has a card without an account.
  const [plugin, setPlugin] = useState<PreviewPluginId>("github")
  const card = usePublicCard(plugin)
  const { state } = card
  const mine = state.status === "ready" ? state : null

  const says =
    state.status === "loading"
      ? t("sora.loading")
      : mine
        ? t("sora.ready", { username: mine.request.username })
        : undefined

  return (
    <section id="top" className="desk border-b-2 border-foreground">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-3 px-5 pb-12 pt-[84px] sm:px-6 lg:grid-cols-[minmax(0,1fr)_640px] lg:grid-rows-[auto_1fr] lg:gap-y-7 lg:pb-10 lg:pt-[74px]">
        <div className="lg:pt-[76px]">
          <HeroCopy titleClassName="text-[29px] sm:text-[48px]" />
        </div>

        <div ref={show.stage} {...show.stageProps} className="relative lg:row-span-2">
          <div className="flex h-[76px] items-end justify-end gap-2 pl-4 lg:h-[88px]">
            <SoraSays show={show} text={says} className="mb-3 lg:mb-5" />
            <img
              src="/sora/sora_main.webp"
              alt={t("soraAlt")}
              width={751}
              height={748}
              fetchPriority="high"
              className="hero-bob -mb-7 mr-2 w-[104px] flex-none lg:w-[116px]"
            />
          </div>

          <div className={cn(STICKER, "relative z-10")}>
            {/* 1. What to show. */}
            <div className="relative border-b-2 border-foreground">
              <Pin step={1} line={show.line} className="absolute -left-4 top-1/2 z-10 -translate-y-1/2" />
              <div
                role="group"
                aria-label={t("showLegend")}
                className="scrollbar-hide flex gap-2 overflow-x-auto rounded-t-[18px] py-3 pl-6 pr-3 sm:flex-wrap"
              >
                {LIVE_CARDS.map((id) => {
                  const Icon = getPluginIcon(id)
                  const on = show.placed.includes(id) || show.flights.some((flight) => flight.id === id)
                  return (
                    <button
                      key={id}
                      type="button"
                      data-chip={id}
                      aria-pressed={on}
                      onClick={() => {
                        card.clear()
                        if (isPreviewPlugin(id)) setPlugin(id)
                        show.toggle(id)
                      }}
                      className={cn(
                        "flex min-h-11 flex-none flex-col items-center justify-center gap-1 rounded-xl border-2 p-1 text-[13px] font-bold transition-colors max-sm:w-[100px] sm:flex-grow sm:flex-row sm:justify-start sm:gap-1.5 sm:pl-1.5 sm:pr-2",
                        on ? "border-foreground bg-cyan-300 text-[#14142b]" : "border-border hover:border-foreground"
                      )}
                    >
                      <span
                        data-sticker
                        className={cn(
                          "flex h-9 w-9 flex-none items-center justify-center rounded-[9px] text-[#14142b] sm:h-7 sm:w-7",
                          on ? "bg-white" : stickerColour(id)
                        )}
                      >
                        {on ? (
                          <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden />
                        ) : (
                          Icon && <Icon className="h-[18px] w-[18px]" />
                        )}
                      </span>
                      <span className="max-w-full truncate">{platformName(id)}</span>
                    </button>
                  )
                })}
                <Link
                  href="/plugins"
                  aria-label={t("show.moreLabel")}
                  className="flex min-h-11 flex-none items-center justify-center rounded-xl px-2 text-[14px] font-extrabold text-link underline decoration-2 underline-offset-4"
                >
                  {t("show.more", { count: OTHERS })}
                </Link>
              </div>
            </div>

            {/* 2. The README with the cards. */}
            <div className="relative">
              <Pin step={2} line={show.line} className="absolute -left-4 top-1.5 z-10" />
              <ReadmeBar
                show={show}
                name={mine ? mine.request.username : undefined}
                className="border-b-2 border-foreground pl-6"
              />
              {mine ? (
                <div className="bg-paper p-3">
                  <img
                    src={mine.src}
                    alt={tPreview("alt", {
                      platform: platformName(mine.request.plugin),
                      username: mine.request.username,
                    })}
                    className="stick mx-auto block max-w-full"
                  />
                </div>
              ) : (
                <div
                  className={cn(
                    "grid gap-3 bg-paper p-3 sm:grid-cols-2",
                    state.status === "loading" && "animate-pulse opacity-50"
                  )}
                >
                  {[0, 2].map((first) => (
                    <div key={first} className={cn("grid content-start gap-3", first > 0 && "max-sm:hidden")}>
                      {[first, first + 1].map((slot) => {
                        const id = show.placed[slot]
                        const coming = show.flights.some((flight) => flight.slot === slot)
                        return (
                          <div
                            key={slot}
                            data-slot={slot}
                            className={cn(
                              "relative flex flex-col justify-center overflow-hidden rounded-xl",
                              SLOTS[slot] === "tall" ? "aspect-[415/292]" : "aspect-[415/172]"
                            )}
                          >
                            {!id && (
                              <span
                                aria-hidden
                                className={cn(
                                  "absolute inset-0 rounded-xl border-2 border-dashed transition-colors",
                                  coming ? "border-foreground bg-cyan-300/30" : "border-foreground/25"
                                )}
                              />
                            )}
                            {id && show.cards && <LiveCard key={id} card={show.cards[id]} draw />}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. The line that puts it on GitHub. */}
            <div className="relative">
              <Pin step={3} line={show.line} className="absolute -left-4 top-1/2 z-10 -translate-y-1/2" />
              <CodeBar show={show} className="rounded-b-[17px] pl-6" />
            </div>
          </div>

          {show.flights.map((flight) => {
            const Icon = getPluginIcon(flight.id)
            return (
              <FlyingSticker key={flight.key} flight={flight} show={show} peel>
                <span
                  className={cn(
                    "flex h-24 w-24 items-center justify-center rounded-[26px] border-2 border-[#14142b] text-[#14142b] shadow-[0_0_0_6px_#fff,0_0_0_8px_#14142b,0_9px_0_6px_#14142b]",
                    stickerColour(flight.id)
                  )}
                >
                  {Icon && <Icon className="h-12 w-12" />}
                </span>
              </FlyingSticker>
            )
          })}
          <ShowCursor show={show} />
        </div>

        <div className="mt-4 lg:mt-0 lg:self-start">
          <div className="max-w-[440px]">
            <p className="mb-2 text-[15px] font-bold">{t("show.mine")}</p>
            <PublicCardForm card={card} plugin={plugin} onUse={show.pause} />
          </div>
          <HeroChecks className="mt-6 grid gap-1.5" />
        </div>
      </div>
    </section>
  )
}
