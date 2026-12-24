import { useLayoutEffect } from "react"
import { startWaiting, usePageLoader } from "@/lib/loading/page-loader"

/** Tells the loading screen that a card is being drawn, for as long as `on`. */
export function useDrawing(on: boolean) {
  useLayoutEffect(() => (on ? startWaiting({ drawing: true }) : undefined), [on])
}

/** The most a loading screen stays for a part of a page that is already there and can be used. */
const HOLD_MS = 1500

/**
 * The page is there but a part of it is not: a loading screen that is in stays a little for it, so
 * the two come together. It never brings one in, and a part that takes long shows its own wait.
 */
export function useHoldLoading(on: boolean, most = HOLD_MS) {
  useLayoutEffect(() => {
    if (!on || usePageLoader.getState().phase !== "shown") return
    const done = startWaiting()
    const id = setTimeout(done, most)
    return () => {
      clearTimeout(id)
      done()
    }
  }, [on, most])
}

/**
 * What a page renders while it cannot be shown yet: nothing of its own, only the wait, which
 * the one loading screen of the site (PageLoader) draws in the shape of the page.
 */
export default function PageWaiting() {
  useLayoutEffect(() => startWaiting({ bare: true }), [])
  return <div className="min-h-dvh bg-background" />
}
