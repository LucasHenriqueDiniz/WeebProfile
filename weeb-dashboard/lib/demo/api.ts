import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import type { Svg } from "@/lib/db/schema"
import { ESSENTIAL_CONFIG_ALIASES } from "@/functions/api/_shared/essential-config-aliases"
import { readSampleValues } from "@/lib/preview/sample-values"
import { demoSiteLinks, demoSitePages } from "./site-pages"
import { composeCard } from "./compose"
import type { DemoState } from "./session"

type PluginsConfig = Record<string, { enabled?: boolean; sections?: string[]; [key: string]: unknown }>
type Keys = Record<string, Record<string, string>>

const DAY = 86_400_000
const ago = (ms: number) => new Date(Date.now() - ms).toISOString()

function card(id: string, name: string, order: string[], plugins: PluginsConfig, extra: Partial<Svg> = {}): Svg {
  return {
    id,
    userId: "demo-user",
    slug: id,
    name,
    entityType: "profile",
    artifactType: "profile_card",
    variant: "default",
    style: "default",
    size: "half",
    theme: "default",
    customCss: null,
    pluginsOrder: order.join(","),
    pluginsConfig: plugins,
    uiConfig: {},
    storagePath: null,
    storageUrl: null,
    status: "completed",
    forceRegenerate: false,
    dataHash: null,
    lastGeneratedAt: ago(3 * 3_600_000),
    updatedAt: ago(3 * 3_600_000),
    nextRegenerationAt: ago(-21 * 3_600_000),
    lastPayloadHash: null,
    failCount: 0,
    lastError: null,
    isPaused: false,
    createdAt: ago(12 * DAY),
    ...extra,
  }
}

const on = (sections: string[], fields: Record<string, unknown> = {}) => ({ enabled: true, sections, ...fields })

const LIBRARY: Svg[] = [
  card(
    "demo-perfil",
    "GitHub ListenBrainz MyAnimeList Stats",
    ["github", "listenbrainz", "myanimelist"],
    {
      github: on(["profile", "favorite_languages"], { username: "sora-demo" }),
      listenbrainz: on(["top_albums"], { username: "sora-demo" }),
      myanimelist: on(["anime_bar"], { username: "sora-demo" }),
    },
    { createdAt: ago(DAY) }
  ),
  card(
    "demo-chave",
    "GitHub Stats",
    ["github"],
    { github: on(["calendar", "activity"], { username: "sora-demo" }) },
    {
      status: "failed",
      failCount: 3,
      lastError: '[PARTIAL_PLUGIN_FAILURE] Plugin error(s): {"github":"401 Bad credentials"}',
      lastGeneratedAt: ago(9 * DAY),
      createdAt: ago(40 * DAY),
    }
  ),
  card(
    "demo-terminal",
    "Steam Duolingo Stats",
    ["steam", "duolingo"],
    { steam: on(["statistics"]), duolingo: on(["current_streak", "total_xp"], { username: "sora-demo" }) },
    { style: "terminal", theme: "dracula", createdAt: ago(20 * DAY) }
  ),
  card(
    "demo-sites",
    "Websites About me Stats",
    ["websites", "about"],
    { websites: on(["websites"]), about: on(["links"]) },
    { createdAt: ago(25 * DAY) }
  ),
  card(
    "demo-repositorio",
    "sora-demo/readme",
    ["github_repo"],
    { github_repo: on(["banner"], { owner: "sora-demo", repo: "readme" }) },
    { entityType: "repository", artifactType: "repository_card", size: "full", createdAt: ago(60 * DAY) }
  ),
]

/** The links of a card with none of its own. */
const TILES = [
  { href: "https://example.com/blog", title: "Blog", layout: "grid" },
  { href: "https://example.com/portfolio", title: "Portfolio", layout: "grid" },
  { href: "https://example.com/games", title: "Games", layout: "grid" },
]

const json = (body: unknown, status = 200) => Response.json(body, { status })
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Where the tab keeps what was done, for a reload and for the pages it opens in another tab. */
export const DEMO_ACCOUNT = "weeb:demo:account"

interface Account {
  svgs: Svg[]
  keys: Keys
  /** The number of the next card made. */
  next: number
}

function keptAccount(): Account | null {
  try {
    return JSON.parse(sessionStorage.getItem(DEMO_ACCOUNT) ?? "null")
  } catch {
    return null
  }
}

/** The account of the demonstration, of this tab: `?demo=` starts it over. */
export function demoApi(
  state: DemoState
): (path: string, init: { method: string; body: string | null }) => Promise<Response | null> {
  const kept = keptAccount()
  let svgs: Svg[] = kept?.svgs ?? (state === "cards" ? structuredClone(LIBRARY) : [])
  const keys: Keys =
    kept?.keys ??
    (state === "cards" ? { github: { pat: ago(200 * DAY) }, lastfm: {}, steam: { steamId: ago(90 * DAY) } } : {})
  let next = kept?.next ?? 1

  const keep = () => {
    try {
      // An image lives only in the page that made it
      const account: Account = { svgs: svgs.map((svg) => ({ ...svg, storageUrl: null })), keys, next }
      sessionStorage.setItem(DEMO_ACCOUNT, JSON.stringify(account))
    } catch {
      // No room for it: the demonstration goes on in this page
    }
  }

  const keysOf = (plugin: string) =>
    (PLUGINS_METADATA as Record<string, { essentialConfigKeysMetadata?: { key: string; label: string }[] }>)[plugin]
      ?.essentialConfigKeysMetadata ?? []
  const savedAt = (plugin: string, key: string) =>
    keys[plugin]?.[key] ?? keys[ESSENTIAL_CONFIG_ALIASES[plugin] ?? ""]?.[key]

  const draw = async (svg: Svg) => {
    const config = svg.pluginsConfig as PluginsConfig
    const order = (svg.pluginsOrder || Object.keys(config).join(",")).split(",").filter(Boolean)
    svg.storageUrl = await composeCard(
      order.map((plugin) => ({ plugin, sections: config[plugin]?.sections ?? [], config: config[plugin] ?? {} })),
      svg.style as "default" | "terminal",
      svg.size as "half" | "full"
    )
  }
  // Each card's image on its own, so that a page waits for the one it shows and no other.
  const drawn = new Map(svgs.map((svg) => [svg.id, draw(svg)]))

  const finish = async (svg: Svg) => {
    await draw(svg)
    const now = new Date().toISOString()
    Object.assign(svg, { status: "completed", lastError: null, failCount: 0, lastGeneratedAt: now, updatedAt: now })
    svg.nextRegenerationAt = ago(-DAY)
  }

  const answer = async (path: string, method: string, body: string | null): Promise<Response | null> => {
    const url = new URL(path, window.location.origin)
    const parts = url.pathname.replace(/^\/api\//, "").split("/")
    const data = body ? JSON.parse(body) : {}
    if (parts[0] === "svgs") await (parts[1] ? drawn.get(parts[1]) : Promise.all(drawn.values()))
    await wait(250)

    switch (parts[0]) {
      case "templates":
        // The public list is the real one; a like is only pretended.
        return method === "GET" ? null : json({ success: true, like: {} })
      case "fonts":
      case "preview":
      case "health":
        return null
      // The person of the demonstration has no accounts: theirs are the sample's
      case "drawing-values":
        if (data.plugin === "websites") return json({ values: await demoSitePages(data.config?.websites_items) })
        // Pictures embedded, as the route answers them
        return json({ values: await readSampleValues(data.plugin, data.config, { embedded: true }) })
      case "profile": {
        for (const [plugin, values] of Object.entries((data.essentialConfigs ?? {}) as Keys)) {
          for (const key of Object.keys(values)) (keys[plugin] ??= {})[key] = new Date().toISOString()
          // As the real one: a new key tries again the cards that failed without it.
          for (const svg of svgs) {
            if (svg.status === "failed" && plugin in (svg.pluginsConfig as PluginsConfig)) await finish(svg)
          }
        }
        if (parts[1] === "essential-configs") return json({ essentialConfigs: {}, missingConfigs: [] })
        return json({ success: true, profile: { username: "sora-demo" } })
      }
      case "secrets": {
        if (parts[1] === "presence") {
          const plugins = (url.searchParams.get("enabledPlugins") ?? "").split(",").filter(Boolean)
          const presence = Object.fromEntries(
            plugins.map((plugin) => [
              plugin,
              Object.fromEntries(
                keysOf(plugin).map(({ key }) => {
                  const updatedAt = savedAt(plugin, key)
                  return [key, { exists: !!updatedAt, updatedAt, shared: !!updatedAt && !keys[plugin]?.[key] }]
                })
              ),
            ])
          )
          const missingSecrets = plugins
            .map((pluginName) => ({
              pluginName,
              missingKeys: keysOf(pluginName).filter(({ key }) => !savedAt(pluginName, key)),
            }))
            .filter(({ missingKeys }) => missingKeys.length > 0)
          return json({ presence, missingSecrets })
        }
        if (method === "DELETE") {
          delete keys[parts[1]!]?.[decodeURIComponent(parts[2] ?? "")]
          return json({ success: true })
        }
        return json({
          secrets: Object.entries(keys).flatMap(([plugin, values]) =>
            Object.entries(values).map(([key, updatedAt]) => ({ plugin, key, updatedAt }))
          ),
        })
      }
      case "svgs": {
        const svg = svgs.find((item) => item.id === parts[1])
        if (!parts[1]) {
          if (method !== "POST") return json({ svgs })
          const created = { ...card(`demo-${next++}`, data.name, [], {}), ...data, status: "pending" } as Svg
          Object.assign(created, { createdAt: new Date().toISOString(), lastGeneratedAt: null, storageUrl: null })
          svgs = [created, ...svgs]
          return json({ svg: created, created: true })
        }
        if (!svg) return json({ error: "Not found" }, 404)
        if (parts[2] === "tiles") {
          const links = await demoSiteLinks((svg.pluginsConfig as PluginsConfig).websites)
          return json({ tiles: links.length ? links : TILES, narrow: false })
        }
        if (parts[2] === "generate") {
          await wait(1200)
          const config = svg.pluginsConfig as PluginsConfig
          // The revoked token of the example stays revoked until another one is saved.
          if (svg.status === "failed" && config.github) {
            const message = svg.lastError ?? ""
            return json({ error: message, message }, 502)
          }
          await finish(svg)
          return json({ success: true, svg })
        }
        if (method === "PUT") Object.assign(svg, data, { updatedAt: new Date().toISOString() })
        if (method === "DELETE") svgs = svgs.filter((item) => item !== svg)
        return json({ svg: { ...svg }, success: true })
      }
      case "account":
        svgs = []
        return json({ success: true })
      default:
        return json({ error: "Not in the demonstration" }, 501)
    }
  }

  return async (path, { method, body }) => {
    const response = await answer(path, method, body)
    if (method !== "GET") keep()
    return response
  }
}
