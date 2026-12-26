import { SITE_ORIGIN } from "../site"

/**
 * What index.html says about a page in its head, for who reads it without running the app: search
 * engines, and the previews of links in Discord, LinkedIn, X and WhatsApp. Used by the build
 * (public-pages.ts) and by the page of a template (functions/templates/[id].ts), so nothing of Node here.
 */

export const SITE_NAME = "WeebProfile"

export interface PageHead {
  /** `/plugins` */
  route: string
  /** Without the site's name. */
  title: string
  description: string
  /** The page's own picture, 1200x630. Without one, it is the site's. */
  image?: { path: string; alt: string }
}

const ENTITIES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }

export function escaped(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ENTITIES[character]!)
}

/** Replaces what must be in the template exactly once, so that a change to index.html cannot drop a tag in silence. */
export function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  const found = html.match(new RegExp(pattern.source, `${pattern.flags}g`))?.length ?? 0
  if (found !== 1) throw new Error(`index.html: expected one ${pattern.source}, found ${found}`)
  return html.replace(pattern, () => replacement)
}

const setMeta = (html: string, key: "name" | "property", name: string, content: string) =>
  replaceOnce(
    html,
    new RegExp(`<meta\\s+${key}="${name}"\\s+content="[^"]*"\\s*/>`),
    `<meta ${key}="${name}" content="${content}" />`
  )

export function withHead(template: string, page: PageHead): string {
  const title = escaped(`${page.title} · ${SITE_NAME}`)
  const description = escaped(page.description)
  const url = escaped(`${SITE_ORIGIN}${page.route}`)

  let html = replaceOnce(
    template,
    /<title>[^<]*<\/title>/,
    `<title>${title}</title>\n    <link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />`
  )
  html = setMeta(html, "name", "description", description)
  html = setMeta(html, "property", "og:title", title)
  html = setMeta(html, "property", "og:description", description)
  if (page.image) {
    html = setMeta(html, "property", "og:image", escaped(`${SITE_ORIGIN}${page.image.path}`))
    html = setMeta(html, "property", "og:image:alt", escaped(page.image.alt))
    html = setMeta(html, "name", "twitter:image:alt", escaped(page.image.alt))
  }
  return html
}
