import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { drawCustom, type DrawingValues, type FieldValues } from "@weeb/weeb-plugins/custom"
import { drawingFonts, drawingImage } from "@/lib/custom/drawing-image"

export function useDrawingFonts(): string {
  const [fonts, setFonts] = useState("")
  useEffect(() => {
    let here = true
    void drawingFonts().then((css) => here && setFonts(css))
    return () => {
      here = false
    }
  }, [])
  return fonts
}

export interface PictureInput {
  text: string
  fields: FieldValues
  values: DrawingValues
  /** The card's theme, the same object while it does not change. */
  theme: Record<string, string>
  scope: string
  /** None: the drawing's own. */
  width?: number
  fonts: string
}

/** The whole drawing as a still picture, or why it cannot be drawn: drawn again only when what it shows changes. */
export function useDrawingPicture({ text, fields, values, theme, scope, width, fonts }: PictureInput) {
  // A color being dragged does not wait for the picture
  const given = useDeferredValue(JSON.stringify(fields))
  return useMemo(() => {
    try {
      const drawing = drawCustom({ text, fields: JSON.parse(given), values, scope, width })
      return { src: drawingImage(drawing.svg, { fonts, variables: theme }), height: drawing.height }
    } catch (error) {
      return { error }
    }
  }, [text, given, values, theme, scope, width, fonts])
}
