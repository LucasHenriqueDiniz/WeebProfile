// What the Functions store about a card's tiles and the card page reads back.

/**
 * Other drawings of a "row" tile (TileVariant in weeb-plugins), each stored next to it as
 * `<n>-<variant>.svg`. The README's <picture> asks for the one that fits the reader.
 */
export const TILE_VARIANTS = ["narrow", "dark", "narrow-dark"] as const
export type TileVariant = (typeof TILE_VARIANTS)[number]

/**
 * How a README lays the tiles out (TileLayout in weeb-plugins): "grid" for the
 * websites, three to a row; "inline" for link badges, each at its own width; "row" for
 * the pieces of a scene, joined edge to edge.
 */
export type TileLayout = "grid" | "inline" | "row"

/** A tile as the manifest lists it, for the snippet: no image, only its link, name and layout. */
export interface TileManifestEntry {
  href: string
  title: string
  layout: TileLayout
  /** "row" only: how many tiles share its row, and which other drawings it has. */
  columns?: number
  variants?: TileVariant[]
}
