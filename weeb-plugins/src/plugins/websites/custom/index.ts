/**
 * The banner and pill styles of Websites, where each site is a drawing: which one a site gets,
 * what it reads and the ready ones.
 */
import { templateText } from "../../shared/custom/draw"
import { DrawingError } from "../../shared/custom/drawing-error"
import { type CustomDesign, type CustomOptions, drawsOwn, fieldsOf } from "../../shared/custom/source"
import { type DrawingUse, drawingUse, type FieldValues, parseTemplate } from "../../shared/custom/template"
import { arrow } from "./arrow"
import { balloon } from "./balloon"
import { button } from "./button"
import { shop } from "./shop"
import { websiteItems, websiteValues } from "./variables"
import { windowDesign } from "./window"

export type DrawingStyle = "banner" | "pill"

/** The style of a card whose sites are drawings, or null for the other ones. */
export const drawingStyleOf = (variant: unknown): DrawingStyle | null =>
  variant === "banner" || variant === "pill" ? variant : null

export const websitesDrawings = {
  designs: { banner: [windowDesign, shop, balloon], pill: [button, arrow] } as Record<DrawingStyle, CustomDesign[]>,
  values: websiteValues,
}

export interface SiteDrawing {
  text: string
  /** The person's drawing for a phone, only along with their own. */
  narrow?: string
  fields: FieldValues
}

/** The person's own drawing, else the design they named, of either style, else the style's first. */
export function siteDrawing(options: CustomOptions, style: DrawingStyle): SiteDrawing {
  const fields = fieldsOf(options.custom_fields)
  if (drawsOwn(options)) {
    const narrow = options.custom_svg_narrow
    const hasNarrow = typeof narrow === "string" && narrow.trim() !== ""
    return { text: options.custom_svg!, ...(hasNarrow ? { narrow } : {}), fields }
  }
  const { banner, pill } = websitesDrawings.designs
  const design =
    [...banner, ...pill].find((each) => each.id === options.custom_design) ?? websitesDrawings.designs[style][0]!
  return { text: design.half, fields }
}

/** What a site's drawings read of the site. */
export function siteNeeds(options: CustomOptions, style: DrawingStyle) {
  const { text, narrow, fields } = siteDrawing(options, style)
  const uses: DrawingUse[] = [text, narrow]
    .filter((each) => each !== undefined)
    .map((each) => drawingUse(each, fields, websiteItems))
  const reads = (...names: string[]) => uses.some((use) => names.some((name) => use.names.has(name)))
  return {
    title: reads("title", "title_lines", "title_rows", "letter"),
    description: reads("description", "description_lines", "description_rows"),
    color: reads("color", "ink"),
    image: reads("image"),
    // The letter is written where there is no icon, which only fetching it tells
    icon: reads("icon", "letter"),
  }
}

/** Throws what a drawing that cannot be read throws. */
export function parseSiteDrawing(options: CustomOptions, style: DrawingStyle): void {
  const { text, narrow } = siteDrawing(options, style)
  for (const each of [text, narrow]) if (each !== undefined) parseTemplate(templateText(each))
}

/** An error of a site's drawing says which site. */
export function forSite<T>(domain: string, draw: () => T): T {
  try {
    return draw()
  } catch (error) {
    if (error instanceof DrawingError) error.message = `${domain}: ${error.message}`
    throw error
  }
}
