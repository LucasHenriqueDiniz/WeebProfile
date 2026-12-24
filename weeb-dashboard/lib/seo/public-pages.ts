import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { en as legal } from "../legal/en"
import { LEGAL_UPDATED_AT, type LegalText } from "../legal/types"

/**
 * The public pages besides the home, each written to `dist` as its own HTML file.
 *
 * `/plugins` answers with `plugins.html`. The addresses the app draws itself get `index.html`
 * (public/_redirects), and any other one gets `404.html` and the status 404. With one HTML for
 * every address, a reader that runs no JavaScript (Bing in part, link previews, AI search) saw the
 * same title and an empty page everywhere, and no address said which one it was.
 *
 * The body is what the page says, as plain HTML, for who runs no script; the inline script of
 * index.html hides it from everybody else, who would see it flash in English before React draws the
 * page. The home stays out: its file is also the one `/dashboard` and the rest of the app get.
 */

const ORIGIN = "https://weebprofile-dashboard.pages.dev"
const SITE_NAME = "WeebProfile"
const CONTACT_URL = "https://github.com/LucasHenriqueDiniz/WeebProfile/issues"

/** The parts of `public/locales/en/translation.json` the pages print. */
interface Copy {
  landing: {
    pluginsPage: { title: string; subtitle: string; seoTitle: string }
    plugins: { descriptions: Record<string, string> }
  }
  templatesPage: { title: string; subtitle: string; seoTitle: string }
  legal: { updatedAt: string; contact: string; contactText: string }
}

export interface PublicPage {
  /** `/plugins`: also the file's name. */
  route: string
  title: string
  description: string
  heading: string
  items: { name: string; description: string }[]
  /** Under the heading: when the page last changed. */
  note?: string
  /** A page to read, in place of the list of items. */
  sections?: LegalText["sections"]
}

export function publicPagesOf(copy: Copy, pluginNames: Readonly<Record<string, string>>): PublicPage[] {
  const { plugins, pluginsPage } = copy.landing
  return [
    {
      route: "/plugins",
      title: pluginsPage.seoTitle,
      description: `${pluginsPage.subtitle} ${Object.values(pluginNames).slice(0, 6).join(", ")} and more.`,
      heading: pluginsPage.title,
      items: Object.entries(pluginNames).map(([id, name]) => ({ name, description: plugins.descriptions[id] ?? "" })),
    },
    {
      route: "/templates",
      title: copy.templatesPage.seoTitle,
      description: copy.templatesPage.subtitle,
      heading: copy.templatesPage.title,
      items: [],
    },
    ...(["terms", "privacy"] as const).map((page) => ({
      route: `/${page}`,
      title: legal[page].title,
      description: legal[page].intro,
      heading: legal[page].title,
      items: [],
      note: copy.legal.updatedAt.replace("{{date}}", LEGAL_UPDATED_AT[page]),
      sections: [
        ...legal[page].sections,
        { heading: copy.legal.contact, body: [`${copy.legal.contactText} ${CONTACT_URL}`] },
      ],
    })),
  ]
}

const ENTITIES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }

function escaped(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ENTITIES[character]!)
}

/** Replaces what must be in the template exactly once, so that a change to index.html cannot drop a tag in silence. */
function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  const found = html.match(new RegExp(pattern.source, `${pattern.flags}g`))?.length ?? 0
  if (found !== 1) throw new Error(`index.html: expected one ${pattern.source}, found ${found}`)
  return html.replace(pattern, () => replacement)
}

export function renderPublicPage(template: string, page: PublicPage): string {
  const title = escaped(`${page.title} · ${SITE_NAME}`)
  const description = escaped(page.description)
  const url = `${ORIGIN}${page.route}`
  const items = page.items
    .map(
      ({ name, description: text }) => `<li><strong>${escaped(name)}</strong>${text ? `: ${escaped(text)}` : ""}</li>`
    )
    .join("")
  const text = (page.sections ?? [])
    .map(({ heading, body: blocks }) => {
      const written = blocks.map((block) =>
        typeof block === "string"
          ? `<p class="mt-3 leading-relaxed">${escaped(block)}</p>`
          : `<ul class="mt-3 list-disc space-y-2 pl-5 leading-relaxed">${block.map((item) => `<li>${escaped(item)}</li>`).join("")}</ul>`
      )
      return `<h2 class="mt-9 font-display text-[22px] leading-tight">${escaped(heading)}</h2>${written.join("")}`
    })
    .join("")
  const body = [
    '<main class="static-page relative mx-auto max-w-6xl px-6 pb-24 pt-28">',
    `<a href="/">${SITE_NAME}</a>`,
    `<h1 class="font-heading text-5xl font-extrabold leading-[1.02] tracking-tight text-foreground md:text-6xl">${escaped(page.heading)}</h1>`,
    `<p class="mt-4 text-[17px] leading-relaxed text-muted-foreground">${escaped(page.description)}</p>`,
    page.note ? `<p class="mt-2 text-muted-foreground">${escaped(page.note)}</p>` : "",
    items ? `<ul class="mt-6 text-muted-foreground">${items}</ul>` : "",
    text && `<div class="max-w-[680px]">${text}</div>`,
    "</main>",
  ].join("")

  let html = replaceOnce(
    template,
    /<title>[^<]*<\/title>/,
    `<title>${title}</title>\n    <link rel="canonical" href="${url}" />`
  )
  html = replaceOnce(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${description}" />`
  )
  html = replaceOnce(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${title}" />\n    <meta property="og:url" content="${url}" />`
  )
  html = replaceOnce(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${description}" />`
  )
  return replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`)
}

/**
 * What an address that does not exist answers, with the status 404. Its script draws the app's own
 * not-found page (components/layout/NotFoundPage). It names no address and no description.
 */
export function renderNotFound(template: string): string {
  const html = replaceOnce(template, /<title>[^<]*<\/title>/, `<title>Page not found · ${SITE_NAME}</title>`)
  return replaceOnce(
    html,
    /<div id="root"><\/div>/,
    `<div id="root"><main class="static-page relative mx-auto max-w-6xl px-6 pb-24 pt-28"><h1 class="font-display text-[34px]">Page not found</h1><p class="mt-4"><a href="/">${SITE_NAME}</a></p></main></div>`
  )
}

/** Writes the pages next to the built index.html. */
export function writePublicPages(root: string, outDir: string, pluginNames: Readonly<Record<string, string>>): void {
  const copy = JSON.parse(readFileSync(path.join(root, "public/locales/en/translation.json"), "utf-8")) as Copy
  const template = readFileSync(path.join(outDir, "index.html"), "utf-8")
  for (const page of publicPagesOf(copy, pluginNames)) {
    writeFileSync(path.join(outDir, `${page.route.slice(1)}.html`), renderPublicPage(template, page))
  }
  writeFileSync(path.join(outDir, "404.html"), renderNotFound(template))
}
