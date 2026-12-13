import type { PagesFunction } from "@cloudflare/workers-types"

/**
 * /assets/*: Vite's hashed chunks, which public/_headers caches for a year.
 *
 * A name this deploy does not have (a tab opened before a deploy asking for an old
 * chunk) fell through to the SPA fallback in public/_redirects and got index.html
 * with 200. With the year-long cache, that HTML stayed in the browser and at the edge
 * under the chunk's name. A revert rebuilds the old names, and the lazy route that
 * loads the chunk would then get HTML ("Failed to load module script") until the copy
 * expired. A miss now answers 404 with no-store, which nothing keeps, and the
 * vite:preloadError reload in src/main.tsx fetches the current index.html.
 *
 * A route of its own rather than a middleware at the root, so the Functions only run
 * for /assets/*. Files that exist pass through next() unchanged, with the headers
 * public/_headers gives them.
 */
export const onRequest: PagesFunction = async (context) => {
  const response = await context.next()
  if (response.headers.get("Content-Type")?.includes("text/html")) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } })
  }
  return response
}
