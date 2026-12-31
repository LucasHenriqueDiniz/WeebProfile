import { makePluginCache } from "./cache/plugin-cache.js"
import { makeSiteScreenshot } from "./screenshots/site-screenshot.js"
import type { Env } from "./worker.js"

/**
 * What the plugins borrow from the Worker to fetch. The plugin package owns URL
 * construction while the Worker owns transport: in production this prevents a public
 * workers.dev hop between Workers. Every route that fetches plugin data calls it.
 */
export function wireRuntime(env: Env): void {
  const runtime = globalThis as typeof globalThis & {
    __weebJikanEdgeFetcher?: Env["JIKAN_EDGE"]
    __weebRequireJikanEdgeBinding?: boolean
    __weebSiteScreenshot?: (url: string) => Promise<string | null>
    __weebPluginCache?: ReturnType<typeof makePluginCache>
  }
  runtime.__weebJikanEdgeFetcher = env.JIKAN_EDGE
  runtime.__weebRequireJikanEdgeBinding = true
  runtime.__weebSiteScreenshot = makeSiteScreenshot(env)
  runtime.__weebPluginCache = makePluginCache(env)
}
