import { useEffect, useRef } from "react"

/**
 * Drops the canonical and the og:url once the visitor leaves the page they landed on.
 *
 * Only the pages with a head of their own have them (lib/seo/head.ts), and nothing else in the app
 * rewrites it, so every page opened after one of those would keep saying it is
 * that page to a share button. A crawler opens each address on its own and never gets here.
 */
export function useLandingAddress(pathname: string) {
  const landing = useRef(pathname)
  useEffect(() => {
    if (pathname === landing.current) return
    document.querySelectorAll('link[rel="canonical"], meta[property="og:url"]').forEach((tag) => tag.remove())
  }, [pathname])
}
