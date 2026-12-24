import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { APP_TITLE } from "../../hooks/useDocumentTitle"
import { en as legal } from "../legal/en"
import { publicPagesOf, renderPublicPage } from "./public-pages"

const root = path.resolve(__dirname, "../..")
const template = readFileSync(path.join(root, "index.html"), "utf-8")
const copy = JSON.parse(readFileSync(path.join(root, "public/locales/en/translation.json"), "utf-8"))
const pages = publicPagesOf(copy, { myanimelist: "MyAnimeList", steam: 'Steam <"&">' })

describe("public pages", () => {
  it("covers every address of the sitemap but the home", () => {
    const sitemap = readFileSync(path.join(root, "public/sitemap.xml"), "utf-8")
    const routes = [...sitemap.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((match) => match[1])
    expect(pages.map((page) => page.route)).toEqual(routes.filter((route) => route !== "/"))
  })

  it("gives each page its own title, description, address and heading", () => {
    const html = pages.map((page) => renderPublicPage(template, page))
    expect(html[0]).toContain(`<link rel="canonical" href="https://weebprofile-dashboard.pages.dev/plugins" />`)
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
    expect(html).toContain("<strong>What is kept</strong>: Account: your email address")
    expect(privacy.items).toHaveLength(legal.privacy.sections.length)
  })

  it("keeps the title index.html has as the app's own", () => {
    expect(template).toContain(`<title>${APP_TITLE}</title>`)
  })

  it("stops the build when index.html loses a tag it fills", () => {
    expect(() => renderPublicPage(template.replace("<title>", "<title >"), pages[0]!)).toThrow(/expected one/)
  })
})
