import { useEffect } from "react"

const SITE_NAME = "WeebProfile"

/** The title index.html has, for the routes that set none: the home, sign-in and the dashboard. */
export const APP_TITLE = "WeebProfile: anime, music, game and code cards for your GitHub README"

/**
 * Sets the tab title to "<title> · WeebProfile" while the page is mounted, and puts the
 * app's own back when it leaves: not the one it found, which on /plugins and /templates is the
 * title of that page's own HTML file. index.html has one title for the whole app, so every page
 * shared it in tabs, history and search results.
 *
 * Nothing happens while `title` is empty, e.g. a template that is still loading.
 */
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return
    document.title = `${title} · ${SITE_NAME}`
    return () => {
      document.title = APP_TITLE
    }
  }, [title])
}
