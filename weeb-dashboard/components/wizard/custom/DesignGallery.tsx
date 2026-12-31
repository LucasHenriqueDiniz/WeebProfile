"use client"

import { memo, useDeferredValue, useEffect, useMemo, useState, type Ref } from "react"
import { Check, Sparkles } from "lucide-react"
import { drawCustom, type DrawingValues, type FieldValues } from "@weeb/weeb-plugins/custom"
import { useTranslations } from "@/i18n/use-translations"
import { drawingFonts, drawingImage } from "@/lib/custom/drawing-image"
import { cn } from "@/lib/utils"

export interface Tile {
  id: string
  name: string
  text: string
  fields: FieldValues
}

interface PictureProps {
  values: DrawingValues
  /** The card's theme, the same object while it does not change. */
  theme: Record<string, string>
  scope: string
}

interface DesignGalleryProps extends PictureProps {
  tiles: readonly Tile[]
  chosen: string
  onPick: (id: string) => void
  asking: boolean
  onAsk: () => void
  /** The id of the block the last tile opens. */
  askId: string
  /** The tile of the person's own drawing. */
  ownRef: Ref<HTMLButtonElement>
}

const TILE_FRAME =
  "relative flex h-full w-full flex-col overflow-hidden rounded-2xl border-2 bg-card text-left transition-[border-color,box-shadow] duration-150"

export function DesignGallery({
  tiles,
  chosen,
  onPick,
  asking,
  onAsk,
  askId,
  ownRef,
  values,
  theme,
  scope,
}: DesignGalleryProps) {
  const t = useTranslations("wizard.custom.gallery")
  const [fonts, setFonts] = useState("")
  useEffect(() => {
    let here = true
    void drawingFonts().then((css) => here && setFonts(css))
    return () => {
      here = false
    }
  }, [])

  return (
    // Two to a row, three from 468px. The last one fills what is left of the row, or a row of its own.
    <div className="[container-type:inline-size]">
      <ul className="flex flex-wrap gap-3">
        {tiles.map((tile) => {
          const on = tile.id === chosen
          return (
            <li key={tile.id} className="w-[calc(50%-6px)] [@container(min-width:468px)]:w-[calc((100%-24px)/3)]">
              <button
                ref={tile.id === "own" ? ownRef : undefined}
                type="button"
                aria-pressed={on}
                onClick={() => onPick(tile.id)}
                className={cn(
                  TILE_FRAME,
                  on ? "border-foreground shadow-ledge-sm" : "border-border hover:border-foreground"
                )}
              >
                <span className="relative block aspect-[4/3] w-full bg-paper">
                  <Picture tile={tile} values={values} theme={theme} scope={scope} fonts={fonts} />
                  {on && (
                    <span
                      aria-hidden
                      className="stick absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-foreground bg-cyan-400 text-[#14142b]"
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "flex min-h-11 w-full flex-1 items-center border-t-2 px-3 py-1.5 text-[14px] font-extrabold leading-tight",
                    on ? "border-foreground" : "border-border"
                  )}
                >
                  {tile.name}
                </span>
              </button>
            </li>
          )
        })}
        <li className="min-w-[140px] flex-1 [container-type:inline-size]">
          <button
            type="button"
            aria-expanded={asking}
            aria-controls={askId}
            onClick={onAsk}
            className={cn(
              "flex h-full min-h-14 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-foreground bg-card px-3 py-2 text-center hover:bg-accent [@container(min-width:220px)]:flex-row [@container(min-width:220px)]:gap-3 [@container(min-width:220px)]:text-left",
              asking && "bg-accent"
            )}
          >
            <Sparkles aria-hidden className="h-6 w-6 flex-none" />
            <span>
              <span className="block text-balance text-[15px] font-extrabold leading-tight">{t("askAi")}</span>
              <span className="block text-[13px] leading-snug text-muted-foreground">{t("askAiNote")}</span>
            </span>
          </button>
        </li>
      </ul>
    </div>
  )
}

/** The whole drawing as a still picture: drawn again only when what it shows changes. */
const Picture = memo(function Picture({
  tile,
  values,
  theme,
  scope,
  fonts,
}: PictureProps & { tile: Tile; fonts: string }) {
  // A color being dragged does not wait for the picture
  const fields = useDeferredValue(JSON.stringify(tile.fields))
  const src = useMemo(() => {
    try {
      const { svg } = drawCustom({ text: tile.text, fields: JSON.parse(fields), values, scope, width: 415 })
      return drawingImage(svg, { fonts, variables: theme })
    } catch {
      // A drawing with a mistake: the status line says which
      return undefined
    }
  }, [tile.text, fields, values, theme, scope, fonts])

  // Out of the flow: a tall drawing does not stretch its tile
  return src ? (
    <img src={src} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain p-2" />
  ) : null
})
