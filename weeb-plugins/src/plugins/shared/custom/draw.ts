/** Template in, one safe `<svg>` out. */
import { withoutBareTexts } from "./bare-texts"
import type { RemovedPart } from "./css-filter"
import { DrawingError, lineAt } from "./drawing-error"
import { fontWeights } from "./font-weights"
import { MAX_TEMPLATE_CHARS } from "./limits"
import { encodeAttribute, filterDrawing } from "./svg-filter"
import { readSvg } from "./svg-reader"
import { type DrawingValues, type FieldValues, fillTemplate, parseTemplate } from "./template"
import { viewBoxOf } from "./view-box"

export interface DrawInput {
  text: string
  values: DrawingValues
  fields?: FieldValues
  /** Keeps this drawing's ids, classes and animations apart from the rest of the card: "c_github". */
  scope: string
  /** Width in px the drawing is shown at, the viewBox's own without it. Height follows the viewBox. */
  width?: number
  /** The editor draws sample data whose images are https addresses. Only an address that is one of `values` passes. */
  remoteImages?: boolean
}

export interface CustomDrawing {
  svg: string
  width: number
  height: number
  missing: string[]
  removed: RemovedPart[]
  /** Which of Poppins' weights its texts write in. */
  weights: number[]
  /** Whether it reads a color of the card: a `--default-color-…` variable or `currentColor`. */
  usesTheme: boolean
}

/** U+E000 is what `checkDrawing` blanks `{{ }}` with, so no drawing may hold it. */
export function templateText(text: string): string {
  const clean = text.replaceAll("\ue000", "")
  if (clean.length > MAX_TEMPLATE_CHARS) throw new DrawingError("too_long")
  return clean
}

function httpsValues(value: unknown, into: Set<string>, depth: number): Set<string> {
  if (typeof value === "string") {
    if (value.startsWith("https://")) into.add(value)
  } else if (value !== null && typeof value === "object" && depth < 8) {
    for (const item of Object.values(value)) httpsValues(item, into, depth + 1)
  }
  return into
}

/**
 * The drawing stays in its own box, whatever its stylesheet says about the root: it cannot
 * move or grow. In a `style` attribute, so that nothing in the drawing outranks it. What a
 * filter of the root paints around the box, the section that holds the drawing cuts.
 */
function boxLock(width: number, height: number): string {
  const still = ["transform", "translate", "rotate", "scale", "offset"].map((name) => `${name}:none!important`)
  return [...still, `width:${width}px!important`, `height:${height}px!important`, "overflow:hidden!important"].join(";")
}

/** What XML 1.0 leaves out of `Char`: one of these, even from a CSS escape, and no browser draws the card. */
// eslint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu

const reducedMotion = (scope: string) =>
  `<style>@media (prefers-reduced-motion:reduce){.${scope},.${scope} *{animation:none!important}}</style>`

/** The widest a drawing of its own size comes out: a full card. */
const MAX_NATURAL_WIDTH = 830

const THEME_READ = /--default-color-|currentcolor/i

/** A name in the card is the scope, two underscores and the author's name: no two scopes can give the same one. */
const SCOPE = /^c(?:_[a-z0-9]+)+$/

export function drawCustom(input: DrawInput): CustomDrawing {
  const { scope, width: asked } = input
  if (!SCOPE.test(scope)) throw new Error("A drawing's scope is like c_github: c, then words, one _ before each")
  if (asked !== undefined && (!Number.isFinite(asked) || asked <= 0))
    throw new Error("A drawing's width is a number above 0")

  const text = templateText(input.text)
  const filled = fillTemplate(parseTemplate(text), input.values, input.fields)
  const lineOf = (offset: number) => lineAt(text, filled.templateOffset(offset))
  const { root } = readSvg(filled.text, { lineOf })
  withoutBareTexts(root, filled.written)
  const viewBox = viewBoxOf(root, lineOf(root.start))
  const width = asked ?? Math.min(MAX_NATURAL_WIDTH, Math.max(1, Math.round(viewBox[2])))
  const height = Math.max(1, Math.round((width * viewBox[3]) / viewBox[2]))
  const images = input.remoteImages ? httpsValues(input.values, new Set(), 0) : new Set<string>()
  const filtered = filterDrawing(root, { scope, images })

  const style = filtered.rootAttributes.find(([name]) => name === "style")?.[1]
  const lock = boxLock(width, height)
  const attributes: [string, string][] = [
    ["xmlns", "http://www.w3.org/2000/svg"],
    ["class", filtered.rootClasses.join(" ")],
    ["width", String(width)],
    ["height", String(height)],
    ["viewBox", viewBox.join(" ")],
    ["preserveAspectRatio", "none"],
    ...filtered.rootAttributes.filter(([name]) => name !== "style"),
    ["style", style ? `${style};${lock}` : lock],
  ]
  const head = attributes.map(([name, value]) => ` ${name}="${encodeAttribute(value)}"`).join("")
  const svg = `<svg${head}>${filtered.content}${reducedMotion(scope)}</svg>`.replace(NOT_XML, "")
  return {
    svg,
    width,
    height,
    missing: filled.missing,
    removed: filtered.removed,
    // Without the rule just added, so that it is never one element over the limit it was read with
    weights: fontWeights(`<svg${head}>${filtered.content}</svg>`.replace(NOT_XML, "")),
    usesTheme: THEME_READ.test(svg),
  }
}
