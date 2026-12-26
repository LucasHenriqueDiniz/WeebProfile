import { useEffect, useState } from "react"
import { Check, Copy, MousePointerClick } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PanelCard, Snippet } from "@/components/dashboard/PanelCard"
import { useTranslations } from "@/i18n/use-translations"
import { useToast } from "@/hooks/use-toast"
import { svgApi } from "@/lib/api"
import { generateBadgesMarkdown, generateSceneMarkdown, generateTilesMarkdown } from "@/lib/utils/markdown"
import { publicTileUrl } from "@/lib/utils/svg-url"
import type { TileManifestEntry, TileVariant } from "@/lib/utils/tiles"

/** Plugins that draw tiles (Plugin.tiles in weeb-plugins): the card page shows this panel for them. */
export const TILE_PLUGINS = ["websites", "about", "scene"] as const

/**
 * The snippets of one image per item, for a card whose plugins draw tiles: one link per
 * site (websites), one per badge (About) and one per sign of a scene. Each image sits in its own link, so
 * an item opens with one click straight from the README.
 *
 * The links come from what the last generation stored (GET /api/svgs/:id/tiles), so
 * each one opens what its image shows. A tile's place in the card is its URL, so the
 * indexes run across every kind. Hidden until there is something stored.
 */
export function TilesPanel({ svgId, generatedAt }: { svgId: string; generatedAt: string | null }) {
  const [tiles, setTiles] = useState<TileManifestEntry[]>([])

  useEffect(() => {
    let cancelled = false
    svgApi
      .tiles(svgId)
      .then(({ tiles }) => {
        if (!cancelled) setTiles(tiles)
      })
      .catch(() => {
        if (!cancelled) setTiles([])
      })
    return () => {
      cancelled = true
    }
    // Again after each generation, which may have changed the items.
  }, [svgId, generatedAt])

  const withSrc = tiles.map((tile, i) => ({ ...tile, src: publicTileUrl(svgId, i) }))
  const sites = withSrc.filter((tile) => tile.layout === "grid")
  const badges = withSrc.filter((tile) => tile.layout === "inline")

  const pieces = tiles.flatMap((tile, i) => {
    if (tile.layout !== "row") return []
    const drawing = (variant: TileVariant) =>
      tile.variants?.includes(variant) ? publicTileUrl(svgId, i, { variant }) : undefined
    return [
      {
        ...tile,
        src: publicTileUrl(svgId, i),
        columns: tile.columns ?? 1,
        dark: drawing("dark"),
        narrow: drawing("narrow"),
        narrowDark: drawing("narrow-dark"),
      },
    ]
  })

  return (
    <>
      <SnippetPanel kind="scene" snippet={generateSceneMarkdown(pieces)} count={pieces.length} />
      <SnippetPanel kind="tiles" snippet={generateTilesMarkdown(sites)} count={sites.length} />
      <SnippetPanel kind="badges" snippet={generateBadgesMarkdown(badges)} count={badges.length} />
    </>
  )
}

function SnippetPanel({
  kind,
  snippet,
  count,
}: {
  kind: "scene" | "tiles" | "badges"
  snippet: string
  count: number
}) {
  const t = useTranslations(`embed.${kind}`)
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  if (!snippet) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet)
      setCopied(true)
      toast({ title: t("toastCopied"), description: t("toastCopiedDescription", { count }) })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({ title: t("toastError"), variant: "destructive" })
    }
  }

  return (
    <PanelCard
      icon={MousePointerClick}
      title={t("title")}
      action={
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? <Check strokeWidth={3} /> : <Copy />}
          {copied ? t("copied") : t("copy")}
        </Button>
      }
    >
      <p className="mb-2 text-[14px] leading-snug text-muted-foreground">{t("description")}</p>
      <p className="mb-3 text-[14px] leading-snug text-muted-foreground">{t("note")}</p>
      <Snippet>{snippet}</Snippet>
    </PanelCard>
  )
}
