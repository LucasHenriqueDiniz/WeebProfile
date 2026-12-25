import { useEffect } from "react"

/** Keeps the page out of search engines while it is on screen, or while `on`. */
export function useNoIndex(on = true) {
  useEffect(() => {
    if (!on) return
    const meta = document.createElement("meta")
    meta.name = "robots"
    meta.content = "noindex"
    document.head.append(meta)
    return () => meta.remove()
  }, [on])
}
