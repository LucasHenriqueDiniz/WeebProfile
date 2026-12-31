/**
 * Before a drawing is stored: the template is checked without data, and whatever would run or
 * load is cut from the text. Everything else stays exactly as written.
 */
import { cssDangers, type RemovedPart } from "./css-filter"
import { DrawingError, lineAt } from "./drawing-error"
import { templateText } from "./draw"
import { MAX_REMOVED_PARTS } from "./limits"
import {
  attributeOf,
  canonicalName,
  embeddedHref,
  filterDrawing,
  forbiddenAnimation,
  isBookkeeping,
  isEventAttribute,
  localName,
} from "./svg-filter"
import { ANIMATION_VALUES, CSS_VALUE_ATTRIBUTES, ELEMENTS, NOTE_ELEMENTS, OPENED_ELEMENTS } from "./svg-names"
import { type Piece, readSvg, type XmlAttribute, type XmlDocument, type XmlElement, type XmlText } from "./svg-reader"
import {
  checkRepeats,
  type DrawingField,
  type FieldValues,
  parseDeclaration,
  parseTemplate,
  scanTags,
} from "./template"
import { viewBoxOf } from "./view-box"

export interface CheckedDrawing {
  text: string
  fields: DrawingField[]
  removed: RemovedPart[]
}

const MAX_PASSES = 3
const MASK_CHARACTER = "\ue000"

/** Each `{{ }}` blanked at the same length, so that an offset is also one of the author's text. */
function mask(text: string): string {
  let out = ""
  let done = 0
  for (const tag of scanTags(text)) {
    out += text.slice(done, tag.start) + MASK_CHARACTER.repeat(tag.end - tag.start)
    done = tag.end
  }
  return out + text.slice(done)
}

/** The blocks and field declarations of a piece being cut: without them the template would not be the same. */
function keptTags(source: string): string[] {
  const isStructure = (body: string) => {
    if (body.startsWith("#") || body.startsWith("/")) return true
    const declaration = parseDeclaration(body)
    return declaration !== null && declaration !== "bad"
  }
  return scanTags(source)
    .filter(({ body }) => isStructure(body))
    .map(({ start, end }) => source.slice(start, end))
}

/** Where kept tags go: they must neither show nor run. */
type Place = "markup" | "attributes" | "cdata"

/** Straight quotes would end the attribute; a label reads the same between curly ones. */
const curlyQuotes = (tag: string) => tag.replace(/"([^"]*)"/g, "“$1”").replaceAll('"', "”")

function keep(tags: string[], place: Place): string {
  if (!tags.length) return ""
  if (place === "attributes") return ` data-kept="${tags.map(curlyQuotes).join("").replaceAll("<", "‹")}"`
  const joined = tags.join("")
  const comment = `<!--${joined.replaceAll("-->", "- ->")}-->`
  return place === "cdata" ? `]]>${comment}<![CDATA[` : comment
}

interface Cut {
  start: number
  end: number
  /** Where to write the kept tags, and as what; by default in place of what is cut. */
  place: Place
  keepAt?: number
}

class Cuts {
  readonly list: Cut[] = []
  readonly removed: RemovedPart[] = []

  add(start: number, end: number, part?: RemovedPart, place: Place = "markup", keepAt?: number): void {
    this.list.push({ start, end, place, keepAt })
    if (part) this.removed.push(part)
  }

  apply(text: string): string {
    const edits: { start: number; end: number; with: string }[] = []
    for (const cut of this.list) {
      const tags = keptTags(text.slice(cut.start, cut.end))
      const kept = keep(tags, cut.place)
      if (cut.keepAt === undefined) edits.push({ start: cut.start, end: cut.end, with: kept })
      else {
        edits.push({ start: cut.start, end: cut.end, with: "" })
        if (kept) edits.push({ start: cut.keepAt, end: cut.keepAt, with: kept })
      }
    }
    edits.sort((a, b) => a.start - b.start || a.end - b.end)
    let out = ""
    let done = 0
    for (const edit of edits) {
      out += text.slice(done, Math.max(done, edit.start)) + edit.with
      done = Math.max(done, edit.end)
    }
    return out + text.slice(done)
  }
}

/** The source ranges behind a range of decoded text. */
function sourceRanges(pieces: Piece[], start: number, end: number): { start: number; end: number; cdata: boolean }[] {
  const ranges: { start: number; end: number; cdata: boolean }[] = []
  // The pieces are in order: go straight to the first that reaches `start`
  let low = 0
  let high = pieces.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (pieces[middle]!.at + pieces[middle]!.length <= start) low = middle + 1
    else high = middle
  }
  for (let i = low; i < pieces.length && pieces[i]!.at < end; i++) {
    const piece = pieces[i]!
    const from = Math.max(start, piece.at)
    const to = Math.min(end, piece.at + piece.length)
    if (from >= to) continue
    const literal = piece.length === piece.sourceLength
    const begin = literal ? piece.from + from - piece.at : piece.from
    const finish = literal ? piece.from + to - piece.at : piece.from + piece.sourceLength
    const last = ranges.at(-1)
    if (last && last.end >= begin && last.cdata === piece.cdata) last.end = Math.max(last.end, finish)
    else ranges.push({ start: begin, end: finish, cdata: piece.cdata })
  }
  return ranges
}

const link = (value: string): RemovedPart => ({ kind: "link", name: value.slice(0, 80) })

/** An address that embeds, points inside the drawing, or is wholly a variable. */
function allowedHref(element: string, value: string): boolean {
  const isVariable = value.includes(MASK_CHARACTER) && !/[^\s\ue000]/.test(value)
  if (value === "" || isVariable) return true
  return embeddedHref(element, value.replaceAll(MASK_CHARACTER, "A")) !== null
}

function holdsCssValue(element: XmlElement, name: string, value: string): boolean {
  if (CSS_VALUE_ATTRIBUTES.has(name) || /url\s*\(|\\/i.test(value)) return true
  const animated = attributeOf(element, "attributeName")?.trim() ?? ""
  return ANIMATION_VALUES.has(name) && CSS_VALUE_ATTRIBUTES.has(animated)
}

/** Why the whole attribute must go, if it must. */
function attributeDanger(element: XmlElement, { name, value }: XmlAttribute): RemovedPart | null {
  if (isEventAttribute(name) || name === "xml:base") return { kind: "attribute", name: name.slice(0, 80) }
  if (localName(name) === "href") return allowedHref(element.name, value) ? null : link(value)
  if (name === "style" || name.startsWith("data-") || name.startsWith("aria-")) return null
  if (!holdsCssValue(element, name, value)) return null
  const parts = ANIMATION_VALUES.has(name) ? value.split(";") : [value]
  return parts.map((part) => cssDangers(part, "value")[0]?.part).find(Boolean) ?? null
}

function cutAttributes(element: XmlElement, cuts: Cuts): void {
  const gone = new Set<string>()
  for (const attribute of element.attributes) {
    const name = canonicalName(attribute.name)
    // Once the first of a name is gone, a repeat of it would take its place
    const danger = attributeDanger(element, attribute)
    if (danger || gone.has(name)) {
      gone.add(name)
      cuts.add(attribute.start, attribute.end, danger ?? undefined, "attributes")
    } else if (attribute.name === "style") {
      for (const { start, end, part } of cssDangers(attribute.value, "declarations")) {
        cuts.removed.push(part)
        for (const range of sourceRanges(attribute.pieces, start, end)) {
          cuts.add(range.start, range.end, undefined, "attributes", attribute.end)
        }
      }
    }
  }
}

function cutStylesheet(element: XmlElement, cuts: Cuts): void {
  const texts = element.children.filter((child): child is XmlText => child.kind === "text")
  let css = ""
  const pieces: Piece[] = []
  for (const text of texts) {
    for (const piece of text.pieces) pieces.push({ ...piece, at: piece.at + css.length })
    css += text.value
  }
  for (const { start, end, part } of cssDangers(css, "stylesheet")) {
    cuts.removed.push(part)
    for (const range of sourceRanges(pieces, start, end)) {
      cuts.add(range.start, range.end, undefined, range.cdata ? "cdata" : "markup")
    }
  }
}

function cutElement(element: XmlElement, cuts: Cuts): void {
  const { name, start, end } = element
  if (isBookkeeping(name)) return cuts.add(start, end)
  if (!ELEMENTS.has(name) && !OPENED_ELEMENTS.has(name) && !NOTE_ELEMENTS.has(name)) {
    return cuts.add(start, end, { kind: "element", name: name.slice(0, 80) })
  }
  const forbidden = forbiddenAnimation(element)
  if (forbidden) return cuts.add(start, end, { kind: "attribute", name: forbidden })
  cutAttributes(element, cuts)
  if (name === "style") cutStylesheet(element, cuts)
  for (const child of element.children) if (child.kind === "element") cutElement(child, cuts)
}

/** Comments an HTML parser would end before XML does, letting markup out. */
function endsEarlyInHtml(comment: string): boolean {
  const body = comment.slice(4, -3)
  return body.startsWith(">") || body.startsWith("->") || body.includes("--!>")
}

/** Whether there is anything but space, comments and `{{ }}` after the root. */
function hasTail(masked: string, from: number): boolean {
  let at = from
  for (;;) {
    const open = masked.indexOf("<!--", at)
    const between = masked.slice(at, open < 0 ? undefined : open)
    if (/[^\s\ue000]/.test(between)) return true
    if (open < 0) return false
    const close = masked.indexOf("-->", open + 4)
    if (close < 0) return true
    at = close + 3
  }
}

function collectCuts(document: XmlDocument, masked: string): Cuts {
  const cuts = new Cuts()
  for (const { start, end, target } of document.instructions) {
    if (target !== "xml") cuts.add(start, end, { kind: "element", name: `?${target.slice(0, 80)}` })
  }
  for (const { start, end } of document.subsets) cuts.add(start, end, { kind: "element", name: "!ENTITY" })
  for (const { start, end } of document.comments) {
    if (start < document.root.end && endsEarlyInHtml(masked.slice(start, end))) {
      cuts.add(start, end, { kind: "element", name: "!--" })
    }
  }
  cutElement(document.root, cuts)
  if (hasTail(masked, document.root.end)) {
    cuts.add(document.root.end, masked.length, { kind: "element", name: "after </svg>" })
  }
  return cuts
}

/** Size of the drawing, when no variable is part of it. */
function checkViewBox(root: XmlElement, line: number): void {
  const size = ["viewBox", "width", "height"].map((name) => attributeOf(root, name) ?? "")
  if (!size.some((value) => value.includes(MASK_CHARACTER))) viewBoxOf(root, line)
}

/** `fields`: the settings it will be drawn with, which may ask for more repeats than its own do. */
export function checkDrawing(text: string, fields: FieldValues = {}): CheckedDrawing {
  let current = templateText(text)
  const removed = new Map<string, RemovedPart>()
  for (let pass = 0; ; pass++) {
    const template = parseTemplate(current)
    checkRepeats(template, fields)
    const masked = mask(current)
    const lineOf = (offset: number) => lineAt(current, offset)
    const document = readSvg(masked, { masked: true, lineOf })
    // Before any cut: a line is one of the text that was given
    checkViewBox(document.root, lineOf(document.root.start))
    const cuts = collectCuts(document, masked)
    if (!cuts.list.length) {
      // Run for its caps: what there is to paint
      filterDrawing(document.root, { scope: "check", images: new Set() })
      return { text: current, fields: template.fields, removed: [...removed.values()].slice(0, MAX_REMOVED_PARTS) }
    }
    if (pass === MAX_PASSES) throw new DrawingError("bad_tag")
    for (const part of cuts.removed) removed.set(`${part.kind} ${part.name}`, part)
    current = cuts.apply(current)
  }
}
