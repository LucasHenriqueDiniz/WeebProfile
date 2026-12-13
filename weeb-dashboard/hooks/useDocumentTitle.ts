import { useEffect } from "react"

const SITE_NAME = "WeebProfile"

/**
 * Sets the tab title to "<title> · WeebProfile" while the page is mounted, and puts the
 * previous one back when it leaves. index.html only has "WeebProfile", so every page
 * shared that one title in tabs, history and search results.
 *
 * Nothing happens while `title` is empty, e.g. a template that is still loading.
 */
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = `${title} · ${SITE_NAME}`
    return () => {
      document.title = previous
    }
  }, [title])
}
