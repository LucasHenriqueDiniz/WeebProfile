/**
 * Lê os metadados de uma página web (Open Graph / <title> / ícones).
 *
 * O parse é feito com regex, e não com HTMLRewriter: este pacote também roda em
 * Node (weeb-debug-tool e os scripts de preview), onde HTMLRewriter não existe.
 *
 * Só o <head> interessa, então a leitura para em `</head>` ou no limite de bytes
 * — o que vier primeiro — para não carregar uma página inteira na memória do Worker.
 */

import { decodeHtmlEntities } from "../../../utils/html-entities"
import { luminance } from "../../shared/custom/color"
import { assertSafePublicUrl } from "../../../utils/url-guard"
import { USER_AGENT } from "../../../utils/user-agent"

const HTML_MAX_BYTES = 256_000
const HTML_TIMEOUT_MS = 8_000

export interface SiteMeta {
  /** URL final, após redirects — base para resolver caminhos relativos. */
  finalUrl: string
  title: string | null
  description: string | null
  imageUrl: string | null
  iconUrl: string | null
  /** The page's theme-color as #rrggbb, or null (see `themeColor`). */
  themeColor: string | null
}

const EMPTY_META = (finalUrl: string): SiteMeta => ({
  finalUrl,
  title: null,
  description: null,
  imageUrl: null,
  iconUrl: null,
  themeColor: null,
})

function clean(value: string | null | undefined): string | null {
  if (!value) return null
  const text = decodeHtmlEntities(value).replace(/\s+/g, " ").trim()
  return text === "" ? null : text
}

/**
 * Lê o corpo da resposta até `</head>` ou até HTML_MAX_BYTES.
 * Usa streaming quando disponível; cai para `response.text()` em ambientes
 * (e mocks de teste) sem `body.getReader`.
 */
async function readHead(response: Response): Promise<string> {
  const body = response.body as ReadableStream<Uint8Array> | null
  if (!body || typeof body.getReader !== "function") {
    return (await response.text()).slice(0, HTML_MAX_BYTES)
  }

  const reader = body.getReader()
  const decoder = new TextDecoder("utf-8")
  let html = ""
  let received = 0

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      received += value.byteLength
      html += decoder.decode(value, { stream: true })
      if (html.includes("</head>") || received >= HTML_MAX_BYTES) break
    }
  } finally {
    // Encerra o download assim que o <head> chegou.
    await reader.cancel().catch(() => undefined)
  }

  return html
}

/** Extrai o `content` de uma <meta> cujo property/name bate com `names`. */
function findMetaContent(html: string, names: string[]): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi)
  if (!tags) return null

  for (const name of names) {
    for (const tag of tags) {
      const keyMatch = tag.match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)
      if (!keyMatch || keyMatch[1]!.trim().toLowerCase() !== name) continue
      const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)
      const content = clean(contentMatch?.[1])
      if (content) return content
    }
  }
  return null
}

/** Procura <link rel="..."> na ordem de preferência dada. */
function findLinkHref(html: string, rels: string[]): string | null {
  const tags = html.match(/<link\b[^>]*>/gi)
  if (!tags) return null

  for (const wanted of rels) {
    for (const tag of tags) {
      const relMatch = tag.match(/\brel\s*=\s*["']([^"']+)["']/i)
      if (!relMatch) continue
      const relValues = relMatch[1]!.trim().toLowerCase().split(/\s+/)
      if (!relValues.includes(wanted)) continue
      const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i)
      const href = clean(hrefMatch?.[1])
      if (href) return href
    }
  }
  return null
}

const HEX_COLOR = /^#([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i
const RGB_COLOR = /^rgba?\(\s*([^)]*)\)$/i
const CHANNEL = /^-?(?:\d+(?:\.\d+)?|\.\d+)%?$/

/** Above this a color is white to the eye, and no drawing is made of it. */
const ALMOST_WHITE = 0.9

/** A CSS color as `#rrggbb`, its alpha aside: a hex or `rgb()`, and nothing else. */
function hexColor(written: string): string | null {
  const hex = HEX_COLOR.exec(written)?.[1]
  if (hex) {
    const full = hex.length < 6 ? [...hex.slice(0, 3)].map((digit) => digit + digit).join("") : hex.slice(0, 6)
    return `#${full.toLowerCase()}`
  }
  const channels = RGB_COLOR.exec(written)?.[1]
    ?.split(/[\s,/]+/)
    .filter(Boolean)
  if (!channels || channels.length < 3 || channels.length > 4) return null
  const bytes = channels.slice(0, 3).map((channel) => {
    if (!CHANNEL.test(channel)) return NaN
    const value = channel.endsWith("%") ? (parseFloat(channel) * 255) / 100 : parseFloat(channel)
    return Math.round(Math.min(255, Math.max(0, value)))
  })
  if (bytes.some(Number.isNaN)) return null
  return `#${bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("")}`
}

/**
 * The color the page says its browser should wear (`<meta name="theme-color">`), the one for
 * every screen before one for some. Null without a usable one, or when it is almost white.
 */
export function themeColor(html: string): string | null {
  const tags = (html.match(/<meta\b[^>]*>/gi) ?? []).filter((tag) =>
    /\bname\s*=\s*["']\s*theme-color\s*["']/i.test(tag)
  )
  const forSome = (tag: string) => Number(/\bmedia\s*=/i.test(tag))
  for (const tag of tags.sort((a, b) => forSome(a) - forSome(b))) {
    const color = hexColor(clean(tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1]) ?? "")
    if (color && luminance(color)! <= ALMOST_WHITE) return color
  }
  return null
}

/** Resolve uma URL possivelmente relativa e descarta o que não for https seguro. */
function resolveSafe(value: string | null, base: string): string | null {
  if (!value) return null
  try {
    const resolved = new URL(value, base).toString()
    assertSafePublicUrl(resolved)
    return resolved
  } catch {
    return null
  }
}

/**
 * Busca a página e devolve seus metadados. Nunca lança: um site fora do ar,
 * bloqueando bots ou servindo algo que não é HTML devolve metadados vazios.
 */
export async function fetchSiteMeta(rawUrl: string, timeoutMs = HTML_TIMEOUT_MS): Promise<SiteMeta> {
  let url: URL
  try {
    url = assertSafePublicUrl(rawUrl)
  } catch {
    return EMPTY_META(rawUrl)
  }

  const controller = new AbortController()
  // Cleared only after the head has been read: clearing it when the headers arrived
  // let a site that trickled its <head> hold the generation indefinitely.
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  let response: Response
  try {
    response = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
      // Aproveita o cache da Cloudflare entre regenerações; ignorado fora do Worker.
      cf: { cacheTtl: 3600, cacheEverything: true },
    } as RequestInit)
  } catch {
    clearTimeout(timeoutId)
    return EMPTY_META(url.toString())
  }

  try {
    return await readSiteMeta(response, url)
  } finally {
    clearTimeout(timeoutId)
  }
}

async function readSiteMeta(response: Response, url: URL): Promise<SiteMeta> {
  if (!response.ok) return EMPTY_META(url.toString())

  const contentType = (response.headers.get("content-type") || "").toLowerCase()
  if (!contentType.includes("html")) return EMPTY_META(response.url || url.toString())

  // Um redirect pode ter levado a um host privado; revalida o destino final.
  const finalUrl = response.url || url.toString()
  try {
    assertSafePublicUrl(finalUrl)
  } catch {
    return EMPTY_META(url.toString())
  }

  let html: string
  try {
    html = await readHead(response)
  } catch {
    return EMPTY_META(finalUrl)
  }

  const titleTag = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]

  return {
    finalUrl,
    title: findMetaContent(html, ["og:title", "twitter:title"]) ?? clean(titleTag),
    description: findMetaContent(html, ["og:description", "twitter:description", "description"]),
    imageUrl: resolveSafe(
      findMetaContent(html, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]),
      finalUrl
    ),
    iconUrl: resolveSafe(findLinkHref(html, ["apple-touch-icon", "apple-touch-icon-precomposed"]), finalUrl),
    themeColor: themeColor(html),
  }
}
