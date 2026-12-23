import { useRef, useState, type PointerEvent } from "react"
import { useTranslations } from "@/i18n/use-translations"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { isTall, LIVE_CARDS, type LiveCardData, type LiveCardId } from "@/lib/landing/live-cards"
import { getPluginIcon } from "@/lib/plugin-icons"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"
import { isPreviewPlugin, type PreviewPluginId } from "@/lib/preview/public-preview"
import { cn } from "@/lib/utils"
import { HeroChecks, HeroCopy, PublicCardForm } from "./HeroCopy"
import { LiveCard } from "./LiveCard"
import { CodeBar, FlyingSticker, Pin, ReadmeBar, ShowCursor, SoraSays } from "./ShowParts"
import { useHeroShow, type SlotKind } from "./useHeroShow"
import { platformName, usePublicCard } from "./usePublicCard"

// Four places of the same size; a phone shows the first two.
const SLOTS: readonly SlotKind[] = ["any", "any", "any", "any"]
const SCRIPT: readonly LiveCardId[] = ["github", "myanimelist", "duolingo", "listenbrainz"]
// Stuck by hand: none is quite straight.
const TILT = [-1.6, 1.2, -0.8, 1.5, -1.2, 0.9, 1.4, -1.5, 0.8]

const pageColour = (id: LiveCardId) => {
  const category = pluginMeta(id)?.category
  return category ? CATEGORY_STYLE[category].page : "bg-muted"
}

/** A card as a sticker: white edge, its category's colour behind, and its name while it is in the album. */
function Sticker({
  id,
  card,
  draw,
  named = false,
}: {
  id: LiveCardId
  card: LiveCardData | undefined
  draw?: boolean
  named?: boolean
}) {
  const Icon = getPluginIcon(id)
  return (
    <span className="flex h-full w-full flex-col rounded-[14px] border-2 border-[#14142b] bg-white p-1.5 text-[#14142b] shadow-ledge-sm">
      <span className={cn("relative min-h-0 flex-1 overflow-hidden rounded-lg", pageColour(id))}>
        {/* Out of the flow: the sticker's height is the page's to say. */}
        <span className="absolute inset-0 flex flex-col">
          <span className={cn("block bg-paper", !isTall(id) && "m-auto w-[94%] overflow-hidden rounded-md")}>
            {card && <LiveCard card={card} draw={draw} />}
          </span>
        </span>
      </span>
      {named && (
        <span className="flex h-6 flex-none items-end gap-1.5 px-0.5 text-[13px] font-extrabold leading-none sm:text-[14px]">
          {Icon && <Icon className="h-4 w-4 flex-none" />}
          <span className="truncate pb-0.5">{platformName(id)}</span>
        </span>
      )}
    </span>
  )
}

/**
 * The hero, second version: an open album. The stickers are on the right page, the README is
 * the left one, and the line to copy is under them. The show pastes a few (useHeroShow) until
 * the visitor does it: by pressing a sticker, or with a mouse by dragging it.
 */
export function HeroAlbum() {
  const t = useTranslations("landing.hero")
  const tPreview = useTranslations("landing.preview")
  const show = useHeroShow(SLOTS, SCRIPT)
  const [plugin, setPlugin] = useState<PreviewPluginId>("github")
  const card = usePublicCard(plugin)
  const { state } = card
  const mine = state.status === "ready" ? state : null
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  const choose = (id: LiveCardId) => {
    card.clear()
    if (isPreviewPlugin(id)) setPlugin(id)
  }

  const dragProps = (id: LiveCardId) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || show.placed.includes(id)) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { x: event.clientX, y: event.clientY, moved: false }
    },
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
      const start = drag.current
      if (!start) return
      const [dx, dy] = [event.clientX - start.x, event.clientY - start.y]
      if (!start.moved && Math.hypot(dx, dy) < 6) return
      start.moved = true
      event.currentTarget.style.transition = "none"
      event.currentTarget.style.transform = `translate(${dx}px, ${dy}px) rotate(-3deg) scale(1.06)`
      event.currentTarget.style.zIndex = "30"
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      const button = event.currentTarget
      const start = drag.current
      if (!start?.moved) return
      const from = button.getBoundingClientRect()
      const slot = document
        .elementsFromPoint(event.clientX, event.clientY)
        .map((element) => element.closest<HTMLElement>("[data-slot]")?.dataset.slot)
        .find(Boolean)
      button.style.transition = ""
      button.style.transform = ""
      button.style.zIndex = ""
      if (slot) {
        choose(id)
        show.drop(id, Number(slot), from)
      }
    },
    onClick: () => {
      const dragged = drag.current?.moved
      drag.current = null
      if (dragged) return
      choose(id)
      show.toggle(id)
    },
  })

  return (
    <section id="top" className="desk border-b-2 border-foreground">
      <div className="mx-auto max-w-6xl px-5 pb-12 pt-[84px] sm:px-6 lg:pb-8 lg:pt-[74px]">
        <div className="lg:max-w-[640px]">
          <HeroCopy titleClassName="text-[29px] sm:text-[46px]" />
        </div>

        <div ref={show.stage} {...show.stageProps} className="relative mt-3 lg:mt-4">
          <div className="flex h-[76px] items-end justify-end gap-2 lg:absolute lg:bottom-full lg:right-2 lg:h-[120px] lg:w-[500px]">
            <SoraSays
              show={show}
              text={
                state.status === "loading"
                  ? t("sora.loading")
                  : mine
                    ? t("sora.ready", { username: mine.request.username })
                    : undefined
              }
              className="mb-3 lg:mb-8"
            />
            <img
              src="/sora/sora_main.webp"
              alt={t("soraAlt")}
              width={751}
              height={748}
              fetchPriority="high"
              className="hero-bob -mb-7 mr-2 w-[104px] flex-none lg:-mb-9 lg:w-[156px]"
            />
          </div>

          {/* The album: its cover shows around the pages, stickers on one and the README on the other. */}
          <div className="relative z-10 grid grid-cols-[minmax(0,1fr)] rounded-[24px] border-2 border-foreground bg-violet-400 p-1.5 shadow-ledge lg:grid-cols-2">
            <div className="relative rounded-[17px] border-2 border-foreground bg-cat-repository lg:rounded-r-none lg:border-r-0">
              <Pin step={1} line={show.line} className="absolute -left-6 top-1.5 z-10" />
              <div
                role="group"
                aria-label={t("showLegend")}
                className="scrollbar-hide grid h-full auto-cols-[132px] grid-flow-col gap-3 overflow-x-auto p-3.5 pl-6 lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-3 lg:grid-rows-3 lg:overflow-visible"
              >
                {LIVE_CARDS.map((id, index) => {
                  const on = show.placed.includes(id) || show.flights.some((flight) => flight.id === id)
                  return (
                    <button
                      key={id}
                      type="button"
                      data-chip={id}
                      aria-pressed={on}
                      aria-label={platformName(id)}
                      {...dragProps(id)}
                      className="group relative h-[104px] w-full select-none transition-transform duration-150 lg:h-full lg:cursor-grab"
                      style={{ rotate: `${TILT[index]}deg` }}
                    >
                      <span
                        data-sticker
                        className={cn(
                          "block h-full transition-[transform,opacity] duration-150 group-hover:-translate-y-1",
                          on && "opacity-25"
                        )}
                      >
                        <Sticker id={id} card={show.cards?.[id]} named />
                      </span>
                      {on && (
                        <span className="absolute inset-0 m-auto h-fit w-fit -rotate-6">
                          <span className="show-pop block whitespace-nowrap rounded-lg bg-[#14142b] px-2.5 py-1 text-[13px] font-extrabold text-white">
                            {t("show.used")}
                          </span>
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="relative rounded-[17px] border-2 border-foreground bg-paper max-lg:mt-1.5 lg:rounded-l-none">
              <Pin step={2} line={show.line} className="absolute -left-6 top-1.5 z-10 lg:-left-[17px]" />
              <ReadmeBar
                show={show}
                name={mine ? mine.request.username : undefined}
                className="rounded-t-[15px] border-b-2 border-foreground bg-card pl-6 lg:rounded-tl-none"
              />
              {mine ? (
                <div className="p-3">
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
                    "grid gap-3 p-3.5 sm:grid-cols-2",
                    state.status === "loading" && "animate-pulse opacity-50"
                  )}
                >
                  {SLOTS.map((_, slot) => {
                    const id = show.placed[slot]
                    const coming = show.flights.some((flight) => flight.slot === slot)
                    return (
                      <div
                        key={slot}
                        data-slot={slot}
                        className={cn("relative aspect-[16/9]", slot > 1 && "max-sm:hidden")}
                      >
                        {id && show.cards ? (
                          <button
                            type="button"
                            onClick={() => {
                              choose(id)
                              show.toggle(id)
                            }}
                            aria-label={t("show.remove", { platform: platformName(id) })}
                            className="block h-full w-full transition-transform duration-150 hover:-translate-y-0.5"
                            style={{ rotate: `${TILT[slot + 2]}deg` }}
                          >
                            <Sticker key={id} id={id} card={show.cards[id]} draw />
                          </button>
                        ) : (
                          <span
                            aria-hidden
                            className={cn(
                              "flex h-full items-center justify-center rounded-[14px] border-2 border-dashed transition-colors",
                              coming ? "border-foreground bg-cyan-300/30" : "border-foreground/30"
                            )}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            {/* The fold between the two pages. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-2 left-1/2 hidden w-8 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#14142b]/15 to-transparent lg:block"
            />
          </div>

          <div className="relative z-10 mt-3">
            <Pin step={3} line={show.line} className="absolute -left-3 top-1/2 z-10 -translate-y-1/2" />
            <CodeBar show={show} className="rounded-2xl pl-7" />
          </div>

          {show.flights.map((flight) => (
            <FlyingSticker key={flight.key} flight={flight} show={show}>
              <Sticker id={flight.id} card={show.cards?.[flight.id]} />
            </FlyingSticker>
          ))}
          <ShowCursor show={show} />
        </div>

        <div className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-[440px_minmax(0,1fr)]">
          <div>
            <p className="mb-2 text-[15px] font-bold">{t("show.mine")}</p>
            <PublicCardForm card={card} plugin={plugin} onUse={show.pause} />
          </div>
          <HeroChecks className="flex flex-wrap content-end gap-x-7 gap-y-1.5" />
        </div>
      </div>
    </section>
  )
}
