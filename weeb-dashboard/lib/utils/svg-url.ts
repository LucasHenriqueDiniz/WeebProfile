/**
 * The address to paste in a README: served by this origin from R2 (functions/svg/[id].ts),
 * so it keeps working if the bucket's public URL changes, and through a regeneration.
 * In-app previews keep using storageUrl, which hits the bucket directly.
 */
export function publicSvgUrl(id: string, origin: string = window.location.origin): string {
  return `${origin}/svg/${id}.svg`
}

/** The card's phone version, for the <picture> of a card that has one. */
export function publicNarrowSvgUrl(id: string, origin: string = window.location.origin): string {
  return `${origin}/svg/${id}-narrow.svg`
}

/**
 * Tile `index` of the card: one site or link badge of a plugin that draws tiles
 * (functions/svg/[id]/[tile].ts). `variant` is another drawing of it, such as "narrow".
 */
export function publicTileUrl(
  id: string,
  index: number,
  { variant, origin = window.location.origin }: { variant?: string; origin?: string } = {}
): string {
  return `${origin}/svg/${id}/${index}${variant ? `-${variant}` : ""}.svg`
}
