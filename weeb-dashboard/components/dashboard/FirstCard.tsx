"use client"

import { useEffect, useState } from "react"
import { ArrowRight } from "lucide-react"
import { BUTTON_PRIMARY, STICKER } from "@/components/landing/sticker"
import { LiveCard } from "@/components/landing/hero/LiveCard"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { loadLiveCards, type LiveCardId, type LiveCards } from "@/lib/landing/live-cards"
import { cn } from "@/lib/utils"

/** What a card can be, one after the other: code, music and anime, games. */
const EXAMPLES: readonly (readonly [LiveCardId, LiveCardId])[] = [
  ["github", "duolingo"],
  ["listenbrainz", "myanimelist"],
  ["steam", "chess"],
]
const EACH = 4600

/**
 * An account with no cards has one thing to do, and this page only says that: what comes out
 * of it at the side, drawing itself, and the button. What goes on the card is picked in the
 * editor, with the card in view. A template and the card of a repository are two quiet links.
 */
export function FirstCard() {
  const t = useTranslations("dashboard.start")
  return (
    <div className="mx-auto grid max-w-[1080px] items-center gap-x-16 gap-y-8 lg:min-h-[min(calc(100svh-150px),640px)] lg:grid-cols-[minmax(0,1fr)_400px]">
      <div>
        <h1 className="font-display text-[34px] leading-[1.12] md:text-[50px]">{t("title")}</h1>
        <p className="mt-3 max-w-[460px] text-[17px] leading-relaxed text-muted-foreground md:text-[18px]">
          {t("subtitle")}
        </p>
        <Link
          href="/dashboard/new/profile"
          className={cn(BUTTON_PRIMARY, "mt-6 min-h-14 px-7 text-[18px] max-sm:w-full")}
        >
          {t("create")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
        <p className="mt-5 flex flex-wrap items-center gap-x-5 text-[15px] font-bold">
          {[
            { href: "/templates", label: t("template") },
            { href: "/dashboard/new/repository", label: t("repository") },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center text-link underline decoration-2 underline-offset-4"
            >
              {label}
            </Link>
          ))}
        </p>
      </div>
      <Example />
    </div>
  )
}

/** A README whose card draws itself, then another, and stops where it began. Still while the pointer is on it. */
function Example() {
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [cards, setCards] = useState<LiveCards | null>(null)
  const [turn, setTurn] = useState(0)
  const [second, setSecond] = useState(still)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    let gone = false
    loadLiveCards()
      .then((loaded) => !gone && setCards(loaded))
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [])

  useEffect(() => {
    if (!cards || still || second) return
    const timer = setTimeout(() => setSecond(true), 1100)
    return () => clearTimeout(timer)
  }, [cards, still, second])

  useEffect(() => {
    if (!cards || still || held || !second || turn >= EXAMPLES.length) return
    const timer = setTimeout(() => {
      setSecond(false)
      setTurn((now) => now + 1)
    }, EACH)
    return () => clearTimeout(timer)
  }, [cards, still, held, second, turn])

  const pair = EXAMPLES[turn % EXAMPLES.length]!
  return (
    <div
      aria-hidden
      className="relative mx-auto w-full max-w-[400px] pt-[96px]"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <img
        src="/sora/sora_main-384.webp"
        alt=""
        width={384}
        height={382}
        className="hero-bob absolute right-5 top-0 w-[136px]"
      />
      <div className={cn(STICKER, "relative overflow-hidden")}>
        <p className="border-b-2 border-foreground px-4 py-2 font-mono text-[14px] font-medium">README.md</p>
        <div className="grid h-[446px] content-start gap-2 bg-paper p-2.5 max-sm:h-[396px]">
          {pair.map((id, index) =>
            cards && (index === 0 || second) ? <LiveCard key={`${turn}/${id}`} card={cards[id]} draw={!still} /> : null
          )}
        </div>
      </div>
    </div>
  )
}
