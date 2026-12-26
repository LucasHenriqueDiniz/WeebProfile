import type { PagesFunction } from "@cloudflare/workers-types"
import { and, eq } from "drizzle-orm"
import { templates } from "../../lib/db/schema"
import { withHead } from "../../lib/seo/head"
import { templateDescriptions } from "../../public/locales/en/translation.json"
import type { CloudflareEnv } from "../api/_shared/auth"
import { getDb } from "../api/_shared/db"

/**
 * The page of a public template: the app's own HTML, with the template's name, text and picture in
 * its head, for a link to it to show the card and not the site. In English, like the rest of what
 * is read without running the app.
 *
 * Any other id, a private template's included, gets the HTML as it is, and so does everybody if the
 * database does not answer: the app says what happened.
 */
export const onRequestGet: PagesFunction<CloudflareEnv & { ASSETS: Fetcher }> = async ({
  request,
  env,
  params,
  next,
}) => {
  const page = await next()
  if (page.status !== 200 || !page.headers.get("content-type")?.startsWith("text/html")) return page
  try {
    const id = params.id as string
    const [template] = await getDb(env)
      .select({ name: templates.name, description: templates.description })
      .from(templates)
      .where(and(eq(templates.id, id), eq(templates.isPublic, true)))
      .limit(1)
    if (!template) return page

    // Drawn by scripts/build-share-images.mjs. A template that has none yet goes with the site's.
    const path = `/share/template-${id}.jpg`
    const drawn = await env.ASSETS.fetch(new URL(path, request.url), { method: "HEAD" })
    const written: Record<string, string> = templateDescriptions
    const description = written[id] ?? template.description
    const html = withHead(await page.clone().text(), {
      route: `/templates/${id}`,
      title: template.name,
      description: description || "A card for your GitHub README, ready to use with your own accounts.",
      image: drawn.ok ? { path, alt: `The "${template.name}" card, with example data.` } : undefined,
    })
    const headers = new Headers(page.headers)
    // They are of the file, which is no longer what goes out.
    headers.delete("etag")
    headers.delete("content-length")
    return new Response(html, { headers })
  } catch (error) {
    console.error("template page: sent without its own head:", error)
    return page
  }
}
