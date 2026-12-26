/**
 * The address to paste in a README: served by this origin from R2 (functions/svg/[id].ts),
 * so it keeps working if the bucket's public URL changes, and through a regeneration.
 * In-app previews keep using storageUrl, which hits the bucket directly.
 */
export function publicSvgUrl(id: string, origin: string = window.location.origin): string {
  return `${origin}/svg/${id}.svg`
}

/**
 * Tile `index` of the card: one site, link badge or piece of a scene, of a plugin that draws
 * tiles (functions/svg/[id]/[tile].ts). `variant` is another drawing of it, such as "dark".
 */
export function publicTileUrl(
  id: string,
  index: number,
  { variant, origin = window.location.origin }: { variant?: string; origin?: string } = {}
): string {
  return `${origin}/svg/${id}/${index}${variant ? `-${variant}` : ""}.svg`
}
