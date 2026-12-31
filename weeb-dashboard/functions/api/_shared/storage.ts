import { TILE_VARIANTS, type TileLayout, type TileManifestEntry, type TileVariant } from "../../../lib/utils/tiles"
import type { CloudflareEnv } from "./auth"

/**
 * SVG storage helpers backed by Cloudflare R2 (bucket binding: SVGS_BUCKET).
 * Public URLs are served via R2_PUBLIC_URL (r2.dev or custom domain).
 *
 * Next to a card live its tiles, one SVG per item of the plugins that draw them
 * (Plugin.tiles in weeb-plugins), and a manifest of where each one links. A README
 * that wants one click per site pastes them side by side (generateTilesMarkdown).
 *
 * A card or a tile made of drawings may also have a phone version, `-narrow.svg`, which
 * the README shows in a narrow window.
 */

/**
 * The most tiles a card can have: the websites plugin's 12 sites and the About plugin's
 * 8 link badges, the plugins that draw them (tiles.test.ts checks the sum). Tiles at or
 * past this index are never written, so a delete of every index up to it clears
 * whatever a card ever had.
 */
export const MAX_TILES = 20

/** What a generation answered for one tile (svg-generator's SvgTile). */
export interface GeneratedTile {
  href: string
  title: string
  svg: string
  width: number
  height: number
  /** Absent from a generator that predates link badges: those were all websites, "grid". */
  layout?: TileLayout
  variants?: Partial<Record<TileVariant, string>>
}

/** What is stored next to a card: its tiles, and whether it has a phone version of its own. */
export interface TilesManifest {
  tiles: TileManifestEntry[]
  narrow: boolean
}

function tileLayout(raw: unknown): TileLayout {
  return raw === "inline" || raw === "drawing" ? raw : "grid"
}

function manifestEntry(
  tile: { href?: unknown; title?: unknown; layout?: unknown },
  variants: readonly unknown[]
): TileManifestEntry {
  const entry = { href: String(tile.href ?? ""), title: String(tile.title ?? ""), layout: tileLayout(tile.layout) }
  const kept = TILE_VARIANTS.filter((variant) => variants.includes(variant))
  return kept.length > 0 ? { ...entry, variants: kept } : entry
}

function svgKey(id: string): string {
  return `svgs/${id}.svg`
}

/** The card's phone version. */
function narrowKey(id: string): string {
  return `svgs/${id}-narrow.svg`
}

export function tileKey(id: string, index: number, variant?: TileVariant): string {
  return `svgs/${id}/tiles/${index}${variant ? `-${variant}` : ""}.svg`
}

/** Every key the tiles of a card can have. */
function allTileKeys(id: string): string[] {
  return Array.from({ length: MAX_TILES }, (_, i) => [
    tileKey(id, i),
    ...TILE_VARIANTS.map((variant) => tileKey(id, i, variant)),
  ]).flat()
}

function tilesManifestKey(id: string): string {
  return `svgs/${id}/tiles.json`
}

/** Every key a card can own: its SVG, its phone version, its manifest and each possible tile. */
function allKeys(id: string): string[] {
  return [svgKey(id), narrowKey(id), tilesManifestKey(id), ...allTileKeys(id)]
}

const SVG_OBJECT = { httpMetadata: { contentType: "image/svg+xml" } }

export async function saveSvgToR2(
  env: CloudflareEnv,
  id: string,
  svgContent: string
): Promise<{ path: string; url: string }> {
  const key = svgKey(id)

  await env.SVGS_BUCKET.put(key, svgContent, SVG_OBJECT)

  return {
    path: key,
    url: `${env.R2_PUBLIC_URL}/${key}`,
  }
}

/**
 * Writes what a generation drew next to the card (its tiles, their phone versions and the
 * card's own), with their manifest, and deletes what it no longer has, so a site the user
 * removed stops being served instead of showing its old image under the link of whatever
 * site now has that place. Past MAX_TILES nothing is written: no plugin draws more, and
 * the deletes would not reach them.
 *
 * Undefined leaves what is stored: the generator did not say (an older one, or it failed
 * to draw). `narrow: null` says the card has no phone version.
 */
export async function saveSidesToR2(
  env: CloudflareEnv,
  id: string,
  tiles: GeneratedTile[] | undefined,
  narrow: string | null | undefined
): Promise<void> {
  if (tiles === undefined && narrow === undefined) return
  // The manifest lists both, so what this answer leaves out is read back from it.
  const stored = tiles === undefined || narrow === undefined ? await getTilesManifestFromR2(env, id) : undefined
  const kept = tiles?.slice(0, MAX_TILES)

  const images = new Map<string, string>()
  kept?.forEach((tile, i) => {
    images.set(tileKey(id, i), tile.svg)
    for (const variant of TILE_VARIANTS) {
      const svg = tile.variants?.[variant]
      if (svg) images.set(tileKey(id, i, variant), svg)
    }
  })
  if (narrow) images.set(narrowKey(id), narrow)
  await Promise.all([...images].map(([key, svg]) => env.SVGS_BUCKET.put(key, svg, SVG_OBJECT)))

  const manifest: TilesManifest = {
    tiles:
      kept?.map((tile) =>
        manifestEntry(
          tile,
          TILE_VARIANTS.filter((variant) => tile.variants?.[variant])
        )
      ) ?? stored!.tiles,
    narrow: narrow === undefined ? stored!.narrow : narrow !== null,
  }
  const stale = [
    ...(kept ? allTileKeys(id).filter((key) => !images.has(key)) : []),
    ...(narrow === null ? [narrowKey(id)] : []),
  ]
  if (manifest.tiles.length === 0 && !manifest.narrow) {
    // Nothing next to the card, which is every card without tiles or drawings: no manifest
    // either, so the panel that offers the snippets does not show.
    await env.SVGS_BUCKET.delete([tilesManifestKey(id), ...stale])
    return
  }

  await env.SVGS_BUCKET.put(
    tilesManifestKey(id),
    JSON.stringify({ tiles: manifest.tiles, ...(manifest.narrow && { narrow: true }) }),
    { httpMetadata: { contentType: "application/json" } }
  )
  if (stale.length > 0) await env.SVGS_BUCKET.delete(stale)
}

async function readText(env: CloudflareEnv, key: string): Promise<string | null> {
  const object = await env.SVGS_BUCKET.get(key)
  return object ? object.text() : null
}

export async function getSvgFromR2(env: CloudflareEnv, id: string): Promise<string | null> {
  return readText(env, svgKey(id))
}

/**
 * The card's phone version, or the card when it has none: a README goes on asking for it
 * after the person takes it out.
 */
export async function getNarrowSvgFromR2(env: CloudflareEnv, id: string): Promise<string | null> {
  return (await readText(env, narrowKey(id))) ?? getSvgFromR2(env, id)
}

/** A tile, or the drawing asked for of it, with the same fallback as the card's. */
export async function getTileFromR2(
  env: CloudflareEnv,
  id: string,
  index: number,
  variant?: TileVariant
): Promise<string | null> {
  const asked = variant ? await readText(env, tileKey(id, index, variant)) : null
  return asked ?? readText(env, tileKey(id, index))
}

/** The manifest. One written before link badges has no layout: it was a website's, "grid". */
export async function getTilesManifestFromR2(env: CloudflareEnv, id: string): Promise<TilesManifest> {
  const object = await env.SVGS_BUCKET.get(tilesManifestKey(id))
  if (!object) return { tiles: [], narrow: false }
  const parsed = (await object.json()) as { tiles?: Array<Partial<TileManifestEntry>>; narrow?: unknown }
  return {
    tiles: Array.isArray(parsed.tiles) ? parsed.tiles.map((tile) => manifestEntry(tile, tile.variants ?? [])) : [],
    narrow: parsed.narrow === true,
  }
}

/** The card's SVG and everything stored next to it. */
export async function deleteSvgFromR2(env: CloudflareEnv, id: string): Promise<void> {
  await env.SVGS_BUCKET.delete(allKeys(id))
}

/** R2 deletes at most this many keys per call (Workers API reference, `delete`). */
const R2_MAX_KEYS_PER_DELETE = 1000

export async function deleteSvgsFromR2(env: CloudflareEnv, ids: string[]): Promise<void> {
  const keys = ids.flatMap(allKeys)
  for (let i = 0; i < keys.length; i += R2_MAX_KEYS_PER_DELETE) {
    await env.SVGS_BUCKET.delete(keys.slice(i, i + R2_MAX_KEYS_PER_DELETE))
  }
}
