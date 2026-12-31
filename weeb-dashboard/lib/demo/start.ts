import { DEMO_ACCOUNT, demoApi } from "./api"
import { demoState } from "./session"
import { DEMO_PAGES } from "./site-pages"

/**
 * Answers this tab's calls to `/api` from memory while the demonstration is on, so nothing in
 * it reaches the database, which preview deploys share with production.
 */
export function startDemo(): void {
  const state = demoState()
  if (!state) return

  // The list a former visit kept has images that lived only in that page.
  localStorage.removeItem("svg-storage")
  if (new URLSearchParams(window.location.search).has("demo")) {
    for (const key of ["wizard-storage", "wizard-ui-state", "weeb:unsaved"]) localStorage.removeItem(key)
    for (const key of [DEMO_ACCOUNT, DEMO_PAGES]) sessionStorage.removeItem(key)
  }

  const answer = demoApi(state)
  const network = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const address = new URL(input instanceof Request ? input.url : String(input), window.location.origin)
    if (address.origin !== window.location.origin || !address.pathname.startsWith("/api/")) return network(input, init)
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase()
    const body = typeof init?.body === "string" ? init.body : null
    return (await answer(address.href, { method, body })) ?? network(input, init)
  }
}
