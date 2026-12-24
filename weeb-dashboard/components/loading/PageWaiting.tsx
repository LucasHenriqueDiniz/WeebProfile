import { useLayoutEffect } from "react"
import { startWaiting, usePageLoader } from "@/lib/loading/page-loader"

/** Tells the loading screen that a card is being drawn, for as long as `on`. */
export function useDrawing(on: boolean) {
  useLayoutEffect(() => (on ? startWaiting({ drawing: true }) : undefined), [on])
}

/** The page is there but a part of it is not: a loading screen that is in stays until it is. It never brings one in. */
export function useHoldLoading(on: boolean) {
  useLayoutEffect(() => {
    if (on && usePageLoader.getState().phase === "shown") return startWaiting()
  }, [on])
}

/**
 * What a page renders while it cannot be shown yet: nothing of its own, only the wait, which
 * the one loading screen of the site (PageLoader) draws in the shape of the page.
 */
export default function PageWaiting() {
  useLayoutEffect(() => startWaiting({ bare: true }), [])
  return <div className="min-h-dvh bg-background" />
}
