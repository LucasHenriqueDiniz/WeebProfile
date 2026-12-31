// What the Functions store about a card's tiles and the card page reads back.

/**
 * Other drawings of a tile (TileVariant in weeb-plugins), each stored next to it as
 * `<n>-<variant>.svg`. The README's <picture> asks for the one that fits the reader:
 * "narrow" is the phone version.
 */
export const TILE_VARIANTS = ["narrow"] as const
export type TileVariant = (typeof TILE_VARIANTS)[number]

/**
 * How a README lays the tiles out (TileLayout in weeb-plugins): "grid" for the
 * websites, three to a row; "inline" for link badges, each at its own width; "drawing"
 * for a site with a drawing of its own, at the size it was made.
 */
export type TileLayout = "grid" | "inline" | "drawing"

/** A tile as the manifest lists it, for the snippet: no image, only its link, name and layout. */
export interface TileManifestEntry {
  href: string
  title: string
  layout: TileLayout
  /** Which other drawings it has. */
  variants?: TileVariant[]
}
