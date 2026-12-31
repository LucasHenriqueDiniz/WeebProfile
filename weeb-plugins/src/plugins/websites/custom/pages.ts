/**
 * What the editor asks of the pages of the person's sites: everything a drawing of a site can
 * write, fetched by the same path as a card's.
 */
import { MAX_WEBSITES, readItems, sanitizeItems } from "../services/items"
import type { SitePage, WebsiteConfigItem, WebsitesConfig, WebsitesData } from "../types"

/** A drawing that reads every variable a page has a say in, so that all of them are fetched. */
const EVERY_VARIABLE = `<svg viewBox="0 0 1 1"><text>{{title}} {{description}} {{color}}</text><image href="{{image}}"/><image href="{{icon}}"/></svg>`

/** A screenshot takes up to half a minute and a browser: the editor shows the page's preview. */
const asked = ({ url, image, image_source }: WebsiteConfigItem): WebsiteConfigItem => ({
  url,
  image,
  image_source: image_source === "screenshot" ? "auto" : image_source,
  custom_design: "own",
  custom_svg: EVERY_VARIABLE,
})

export const websitesItems = {
  fetchConfig(config: WebsitesConfig): WebsitesConfig {
    const items = sanitizeItems(readItems(config), MAX_WEBSITES).map(({ item }) => asked(item))
    const { nonEssential: _replaced, ...rest } = config
    // Every site and everything of it, whatever the card shows
    return {
      ...rest,
      websites_items: items,
      websites_variant: "banner",
      websites_max: MAX_WEBSITES,
      websites_autofill: true,
      websites_show_thumbnail: true,
      websites_show_description: true,
    }
  },

  values(_config: WebsitesConfig, data: WebsitesData): Record<string, SitePage & Record<string, string | undefined>> {
    return Object.fromEntries(
      data.websites.map((site) => [
        site.url,
        {
          title: site.title,
          ...(site.description ? { description: site.description } : {}),
          ...(site.icon ? { icon: site.icon } : {}),
          ...(site.thumbnail ? { image: site.thumbnail } : {}),
          ...(site.color ? { color: site.color } : {}),
        },
      ])
    )
  },
}
