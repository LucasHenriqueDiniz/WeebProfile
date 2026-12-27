/**
 * The snippet people paste into their GitHub README.
 *
 * The URL goes in as given, with no `?v=` cache-buster. The old one froze at copy time,
 * so it never changed again in the README, and GitHub's image proxy (camo) already
 * refetches: it passes on the route's `Cache-Control: max-age=60, s-maxage=60`, and on
 * 15/11/2026 a camo URL for /svg/<id>.svg went from HIT at age 50 to MISS at age 0
 * 64 seconds after the previous miss. A regenerated card shows up within about two
 * minutes (camo's 60s plus the browser's 60s) under the same URL.
 */

export interface EmbedImage {
  /** Alt text: what screen readers say, and what shows if the image fails to load. */
  alt: string
  url: string
}

export interface MarkdownOptions extends EmbedImage {
  size: "half" | "full"
}

/** Quotes and angle brackets would end the attribute or the tag early. */
function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

/**
 * A `]` would close the alt text of `![alt](url)` early, and `*`, `` ` `` or `<` would
 * turn into emphasis, code or HTML. CommonMark lets any ASCII punctuation be
 * backslash-escaped, so all of it is.
 */
function escapeMarkdownAlt(value: string): string {
  return value.replace(/[!-/:-@[-`{-~]/g, "\\$&")
}

function imgTag({ alt, url }: EmbedImage, width?: string): string {
  const widthAttribute = width ? ` width="${width}"` : ""
  return `<img align="top"${widthAttribute} alt="${escapeAttribute(alt)}" src="${escapeAttribute(url)}" />`
}

/**
 * The snippet for one SVG.
 *
 * - full (830px): a plain markdown image. GitHub caps images at `max-width: 100%`, so
 *   it fills the 846px README column and shrinks with it on narrower screens.
 * - half (415px): centred at its natural size. It has no `width`: alone, `width="50%"`
 *   only makes it smaller (154px instead of 308px on a 390px phone). Two halves side by
 *   side come from generateMarkdownForMultipleHalf, which does set it.
 */
export function generateMarkdown({ alt, url, size }: MarkdownOptions): string {
  if (size === "full") {
    return `![${escapeMarkdownAlt(alt)}](${url})`
  }
  return `<p align="center">${imgTag({ alt, url })}</p>`
}

/**
 * Several half SVGs in one paragraph, two per row.
 *
 * Each gets `width="50%"`: at a fixed 415px, two of them only fit the README column
 * at 1280px and wider, and wrap onto separate rows below that. The tags are glued
 * together, because any whitespace between them is a space character that pushes
 * 50% + space + 50% past the column width, and the second one wraps.
 *
 * With an odd count the last one is alone on its row, so it keeps its natural size,
 * like a lone half: at 50% it would be 154px on a 390px phone instead of 308px.
 */
export function generateMarkdownForMultipleHalf(images: EmbedImage[]): string {
  if (images.length === 0) return ""
  if (images.length === 1) return generateMarkdown({ ...images[0], size: "half" })
  const lastAlone = images.length % 2 === 1
  const tags = images.map((image, i) => imgTag(image, lastAlone && i === images.length - 1 ? undefined : "50%"))
  return `<p align="center">${tags.join("")}</p>`
}

/** One site of a tiles snippet: its image, where its link goes and what it is called. */
export interface TileLink {
  href: string
  title: string
  src: string
}

/** Three tiles fill the 846px README column at 279px each, close to their 270px. */
export const TILES_PER_ROW = 3

/** One plain address after `mailto:`, the rule of isEmailAddress in weeb-plugins. */
const MAILTO = /^mailto:([^\s@<>"'(),;:\\?&#%]+@[^\s@<>"'(),;:\\?&#%/]+\.[^\s@<>"'(),;:\\?&#%/]+)$/i

/**
 * The URL as an href, or null unless it is an absolute http(s) URL with no
 * credentials, or a `mailto:` with one plain address (a link badge's email). Same rules
 * as safeLinkHref in weeb-plugins (utils/external-link.tsx), which the generator
 * already applied to these: they are checked again because this is where they turn
 * into a link on the user's profile. GitHub keeps `mailto:` hrefs in a README.
 */
export function linkableUrl(raw: string): string | null {
  const mail = MAILTO.exec(raw.trim())
  if (mail) return mail[1]!.length <= 254 ? `mailto:${mail[1]}` : null
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null
  if (url.username || url.password) return null
  return url.href
}

/**
 * One image per site, each inside a link to the site, three per row.
 *
 * A card in a README is one <img>, and GitHub gives an image one click target: the
 * image itself. Its links only work once the image is opened on its own, so reaching
 * a site takes two clicks. Here each site is its own image, so it takes one.
 *
 * Glued together like generateMarkdownForMultipleHalf, for the same reason: whitespace
 * between the tags is a space character, and three 33% images plus two spaces wrap.
 * The hrefs are written now and stay in the README, so a site added, removed or moved
 * needs the snippet pasted again; the images update by themselves.
 */
export function generateTilesMarkdown(tiles: TileLink[]): string {
  const width = `${Math.floor(100 / TILES_PER_ROW)}%`
  const links = tiles.flatMap((tile) => {
    const href = linkableUrl(tile.href)
    if (!href) return []
    return [`<a href="${escapeAttribute(href)}">${imgTag({ alt: tile.title, url: tile.src }, width)}</a>`]
  })
  return links.length > 0 ? `<p align="center">${links.join("")}</p>` : ""
}

/**
 * One image per link badge, each inside its link, side by side at their own size:
 * the README buttons the About plugin's badges replace.
 *
 * Unlike the site tiles, the tags are separated by a space. It is the gap between
 * badges, and a row of badges is meant to wrap on a narrow screen like words. No
 * width or height either: each badge is drawn at its natural 36px height.
 */
export function generateBadgesMarkdown(tiles: TileLink[]): string {
  const links = tiles.flatMap((tile) => {
    const href = linkableUrl(tile.href)
    if (!href) return []
    return [
      `<a href="${escapeAttribute(href)}"><img alt="${escapeAttribute(tile.title)}" src="${escapeAttribute(tile.src)}" /></a>`,
    ]
  })
  return links.length > 0 ? `<p align="center">${links.join(" ")}</p>` : ""
}

/** One piece of a scene: its image and the ones that replace it on a phone or a dark page. */
export interface ScenePiece extends TileLink {
  /** How many pieces share its row. */
  columns: number
  dark?: string
  narrow?: string
  narrowDark?: string
}

/** A README column is this narrow only on a phone, where GitHub drops the profile's sidebar. */
const PHONE = "(max-width: 600px)"
const DARK = "(prefers-color-scheme: dark)"

/**
 * A scene in pieces that join edge to edge: every sign inside the link to its project.
 *
 * <picture> picks the drawing. GitHub keeps its `media` and answers `prefers-color-scheme`
 * with the reader's GitHub theme, and Safari never tells an SVG inside <img> that the page
 * is dark, so the night has to be another file. Glued together for the same reason as the
 * others here: one space between two pieces would open a gap and push the last one down.
 * A piece without a link (the sea, the end of the beach) is only its picture.
 */
export function generateSceneMarkdown(pieces: ScenePiece[]): string {
  const source = (media: string, url?: string) =>
    url ? `<source media="${media}" srcset="${escapeAttribute(url)}" />` : ""
  const tags = pieces.map((piece) => {
    const width = `${Math.floor(10000 / Math.max(1, piece.columns)) / 100}%`
    const picture =
      `<picture>${source(`${PHONE} and ${DARK}`, piece.narrowDark)}${source(PHONE, piece.narrow)}` +
      `${source(DARK, piece.dark)}${imgTag({ alt: piece.title, url: piece.src }, width)}</picture>`
    const href = linkableUrl(piece.href)
    return href ? `<a href="${escapeAttribute(href)}">${picture}</a>` : picture
  })
  return tags.length > 0 ? `<p align="center">${tags.join("")}</p>` : ""
}
