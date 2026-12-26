import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { APP_TITLE } from "../../hooks/useDocumentTitle"
import { en as legal } from "../legal/en"
import { publicPagesOf, renderNotFound, renderPublicPage } from "./public-pages"

const root = path.resolve(__dirname, "../..")
const template = readFileSync(path.join(root, "index.html"), "utf-8")
const copy = JSON.parse(readFileSync(path.join(root, "public/locales/en/translation.json"), "utf-8"))
const pages = publicPagesOf(copy, { myanimelist: "MyAnimeList", steam: 'Steam <"&">' })

/** The size a JPEG has in its frame header. */
function jpegSize(file: Buffer) {
  for (let at = 2; at < file.length; at += 2 + file.readUInt16BE(at + 2)) {
    const marker = file[at + 1]!
    if (marker >= 0xc0 && marker <= 0xc2) return { width: file.readUInt16BE(at + 7), height: file.readUInt16BE(at + 5) }
  }
  return null
}

describe("public pages", () => {
  it("covers every address of the sitemap but the home", () => {
    const sitemap = readFileSync(path.join(root, "public/sitemap.xml"), "utf-8")
    const routes = [...sitemap.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((match) => match[1])
    expect(pages.map((page) => page.route)).toEqual(routes.filter((route) => route !== "/"))
  })

  it("gives each page its own title, description, address and heading", () => {
    const html = pages.map((page) => renderPublicPage(template, page))
    expect(html[0]).toContain(`<link rel="canonical" href="https://weebprofile.lucashdo.com/plugins" />`)
    expect(html[0]).toContain(`<title>${copy.landing.pluginsPage.seoTitle} · WeebProfile</title>`)
    expect(html[1]).toContain(`${copy.templatesPage.title}</h1>`)
    expect(html[0]!.match(/<title>[^<]*/)![0]).not.toBe(html[1]!.match(/<title>[^<]*/)![0])
    for (const page of html) expect(page).not.toContain('<div id="root"></div>')
  })

  it("names one official address everywhere: sitemap, robots, pages and headers", () => {
    const read = (file: string) => readFileSync(path.join(root, "public", file), "utf-8")
    const origin = read("sitemap.xml").match(/<loc>(https:\/\/[^/]+)/)![1]
    expect(read("robots.txt")).toContain(`Sitemap: ${origin}/sitemap.xml`)
    expect(renderPublicPage(template, pages[0]!)).toContain(`rel="canonical" href="${origin}/plugins"`)
    expect(read("_headers")).toContain(`/\n  Link: <${origin}/>; rel="canonical"\n`)
    expect(read("_headers")).toContain(`/templates/:id\n  Link: <${origin}/templates/:id>; rel="canonical"\n`)
  })

  it("lists the plugins as text, escaped", () => {
    const html = renderPublicPage(template, pages[0]!)
    expect(html).toContain("<strong>MyAnimeList</strong>: Anime and manga stats")
    expect(html).toContain("Steam &lt;&quot;&amp;&quot;&gt;")
  })

  it("prints the whole text of the terms and the privacy policy", () => {
    const privacy = pages.find((page) => page.route === "/privacy")!
    const html = renderPublicPage(template, privacy)
    expect(html).toMatch(/<h2[^>]*>What is kept<\/h2><ul[^>]*><li>Account: your email address/)
    expect(html.match(/<h2/g)).toHaveLength(legal.privacy.sections.length + 1)
    expect(html).toContain("https://github.com/LucasHenriqueDiniz/WeebProfile/issues</p>")
    expect(html).toMatch(/Last updated on \d{4}-\d\d-\d\d</)
  })

  it("links the terms and the privacy policy for who runs no script", () => {
    const noscript = template.match(/<noscript>[\s\S]*<\/noscript>/)![0]
    for (const { route } of pages) expect(noscript).toContain(`href="${route}"`)
  })

  it("answers every route of the app, and leaves the rest to the 404 page", () => {
    const rules = readFileSync(path.join(root, "public/_redirects"), "utf-8")
      .split("\n")
      .filter((line) => line.startsWith("/"))
      .map((line) => line.split(" ")[0]!)
    const answered = (address: string) =>
      pages.some((page) => page.route === address) ||
      rules.some((rule) => new RegExp(`^${rule.replace("*", ".*").replace(/:\w+/, "[^/]+")}$`).test(address))
    const routes = [...readFileSync(path.join(root, "src/router.tsx"), "utf-8").matchAll(/ path: "([^"]+)"/g)]
    expect(routes.length).toBeGreaterThan(15)
    for (const [, route] of routes) {
      if (route !== "/") expect(answered(route!.replace(/\$\w*/g, "x")), route).toBe(true)
    }
    for (const address of ["/nothing", "/legal/privacy", "/assets/old.js", "/templates/a/b"]) {
      expect(answered(address), address).toBe(false)
    }
    const html = renderNotFound(template)
    expect(html).toContain("<title>Page not found · WeebProfile</title>")
    expect(html).not.toContain('rel="canonical"')
  })

  it("shows a picture the size it says, on every page", () => {
    for (const html of [template, ...pages.map((page) => renderPublicPage(template, page))]) {
      const image = html.match(
        /property="og:image" content="https:\/\/weebprofile\.lucashdo\.com(\/share\/[^"]+)"/
      )![1]!
      const file = readFileSync(path.join(root, "public", image))
      expect(jpegSize(file)).toEqual({
        width: Number(html.match(/property="og:image:width" content="(\d+)"/)![1]),
        height: Number(html.match(/property="og:image:height" content="(\d+)"/)![1]),
      })
      // WhatsApp shows none over 600 KB.
      expect(file.length).toBeLessThan(600_000)
      expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
      expect(html).toMatch(/property="og:image:alt"\s+content="[^"]{20,}"/)
    }
  })

  it("keeps the title index.html has as the app's own", () => {
    expect(template).toContain(`<title>${APP_TITLE}</title>`)
  })

  it("stops the build when index.html loses a tag it fills", () => {
    expect(() => renderPublicPage(template.replace("<title>", "<title >"), pages[0]!)).toThrow(/expected one/)
  })
})
