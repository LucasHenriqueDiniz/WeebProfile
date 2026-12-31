/**
 * Tipos do Plugin Websites
 */

import type { CustomOptions } from "../shared/custom/source"
import type { BasePluginConfig, NonEssentialPluginConfig } from "../shared/types/base"

/**
 * Where a site's thumbnail comes from: the page's own preview image (og:image, then its
 * icon), a screenshot of the page, or the image the user gave in `image`. Empty or
 * absent on sites saved before the option: those keep the old rule, `image` when there
 * is one and the page's preview otherwise.
 */
export type WebsiteImageSource = "auto" | "screenshot" | "custom"

/**
 * Um item cru, como o usuário cadastrou no wizard (object-array). The `custom_…` keys are the
 * site's own drawing, for the banner and pill styles.
 */
export interface WebsiteConfigItem extends CustomOptions {
  url: string
  title?: string
  description?: string
  image?: string
  image_source?: WebsiteImageSource | ""
}

/** What a site's page says, for when the person typed nothing. */
export interface SitePage {
  title?: string
  description?: string
  /** Data URI. */
  icon?: string
  /** Data URI: the page's preview, or the fetched image of an item that gives its address. */
  image?: string
  /** #rrggbb */
  color?: string
}

/** Um item já resolvido, com metadados e imagens embutidas. */
export interface WebsiteEntry {
  url: string
  domain: string
  title: string
  description: string | null
  /** Data URI da thumbnail (og:image / apple-touch-icon / favicon) ou null. */
  thumbnail: string | null
  /** Data URI do favicon, usado pela variante compacta. */
  favicon: string | null
  /** For a drawing: the site's icon at a larger size. */
  icon?: string | null
  /** For a drawing: the page's theme color, #rrggbb. */
  color?: string | null
}

export type WebsitesVariant = "grid" | "list" | "featured" | "banner" | "pill"

export interface WebsitesNonEssentialConfig extends NonEssentialPluginConfig {
  websites_items?: WebsiteConfigItem[]
  websites_variant?: WebsitesVariant
  websites_max?: number
  websites_autofill?: boolean
  websites_show_thumbnail?: boolean
  websites_show_description?: boolean
  websites_hide_title?: boolean
  websites_title?: string
}

export interface WebsitesConfig extends BasePluginConfig {
  nonEssential?: WebsitesNonEssentialConfig
  /** In the editor only: the person's sites are drawn with these, by address. */
  previewSites?: Record<string, SitePage>
  [key: string]: unknown // Index signature para compatibilidade com PluginConfig
}

export interface WebsitesData {
  websites: WebsiteEntry[]
}
