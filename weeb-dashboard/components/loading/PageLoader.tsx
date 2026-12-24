import { useEffect, useLayoutEffect, useState } from "react"
import { useRouterState } from "@tanstack/react-router"
import { RotateCw } from "lucide-react"
import { BUTTON_SECONDARY_SM, STICKER } from "@/components/landing/sticker"
import { ENTER_MS, startWaiting, usePageLoader } from "@/lib/loading/page-loader"
import { barOf, barsKept, shapeOf, type Bar } from "@/lib/loading/shape"
import { cn } from "@/lib/utils"
import type { router as siteRouter } from "@/src/router"
import { useSvgStore } from "@/stores/svg-store"
import { loadingText } from "./loading-text"
import { PageShape } from "./PageShape"

/** Sora playing while she waits. One small file; still for who asked for less motion. */
function Sora({ className }: { className?: string }) {
  return (
    <picture>
      <source srcSet="/sora/sora-playing-still.webp" media="(prefers-reduced-motion: reduce)" />
      <img src="/sora/sora-playing.webp" alt="" width={200} height={191} className={className} />
    </picture>
  )
}

/**
 * The one loading screen of the site: over the page before, in the shape of the page that is
 * coming, and gone from over the page that arrived. When it comes in and goes is decided in
 * lib/loading/page-loader; here is only what it looks like. It is outside the router, because the
 * first page has to be awaited before the router draws anything.
 */
export function PageLoader({ router }: { router: typeof siteRouter }) {
  const to = useRouterState({ router, select: (state) => state.location.pathname })
  const from = useRouterState({ router, select: (state) => state.resolvedLocation?.pathname })
  const { phase, slow, drawing, bare } = usePageLoader()
  const cards = useSvgStore((state) => state.svgs.length)
  const knowsCards = useSvgStore((state) => state.lastFetchTime !== null)
  const moving = to !== from

  useEffect(() => {
    // The bars index.html drew before any script ran stay until this screen covers them, or the page is there.
    if (phase === "armed" || (phase === "idle" && from === undefined)) return
    const id = setTimeout(() => document.getElementById("boot")?.remove(), phase === "shown" ? ENTER_MS : 0)
    return () => clearTimeout(id)
  }, [phase, from])
  useLayoutEffect(() => (moving ? startWaiting({ bare: from === undefined }) : undefined), [moving, to, from])

  // Saving a card ends on its page, and until then the address is still the editor's.
  const wanted = drawing && !moving ? "card" : shapeOf(to, cards > 0 || !knowsCards)
  // On the way out it keeps the shape it had.
  const [shape, setShape] = useState(wanted)
  if ((phase === "armed" || phase === "shown") && shape !== wanted) setShape(wanted)
  // The bar beside the screen is the one of the page before, until the next one takes its place.
  const [before, setBefore] = useState<Bar | null>(null)
  useEffect(() => {
    if (phase === "idle" && from !== undefined) setBefore(barOf(shapeOf(from)))
  }, [phase, from])
  const kept = barsKept(bare ? null : before, barOf(shape))

  if (phase === "idle") return null
  const text = loadingText()
  const visible = phase === "shown"
  return (
    <div
      className={cn(
        "page-loader fixed inset-x-0 bottom-0 top-0 z-[60] overflow-hidden bg-background",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
        phase === "armed" && "invisible",
        kept.phoneTop && "max-md:top-16",
        kept.top && "md:top-16",
        kept.phoneBottom && "max-md:bottom-[calc(4rem+2px+env(safe-area-inset-bottom))]"
      )}
    >
      <p role="status" className="sr-only">
        {visible ? (drawing ? text.drawing : text.loading) : null}
      </p>
      <div aria-hidden className="h-full">
        <PageShape
          key={shape}
          shape={shape}
          cards={cards}
          hideTop={cn(kept.phoneTop && "max-md:hidden", kept.top && "md:hidden")}
          hideBottom={kept.phoneBottom ? "hidden" : undefined}
          story={
            drawing && (
              <div className="flex min-h-[380px] flex-col items-center justify-center gap-1 text-center">
                <Sora className="h-auto w-[200px]" />
                <p className="mt-3 font-display text-[22px] leading-tight">{text.drawing}</p>
                <p className="max-w-[300px] text-[15px] text-muted-foreground">
                  {slow ? text.drawingSlow : text.drawingHint}
                </p>
              </div>
            )
          }
        />
      </div>
      {/* The motion: one light over the whole page, which the browser moves by itself even while
          the script of the next page is being read. */}
      <div aria-hidden className="page-loader-light" />
      {slow && !drawing && (
        <div className="absolute inset-x-0 bottom-6 flex justify-center px-4">
          <div role="alert" className={cn(STICKER, "loading-in flex max-w-[520px] items-center gap-4 p-4 pr-5")}>
            {/* The one the bar already has: a slow connection does not need another picture. */}
            <img src="/sora/sora-head.webp" alt="" width={64} height={64} className="h-16 w-16 flex-none" />
            <div>
              <p className="text-[17px] font-extrabold leading-tight">{text.slow}</p>
              <p className="mt-1 text-[14px] leading-snug text-muted-foreground">{text.slowHint}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={cn(BUTTON_SECONDARY_SM, "mt-3")}
              >
                <RotateCw className="h-4 w-4" aria-hidden />
                {text.retry}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
