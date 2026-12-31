/**
 * What the editor does to a drawing's text: write a setting into it, take it out of what an AI
 * answered and tell its tags apart. Text in, text out.
 */
import {
  AS_TEXT,
  drawingFields,
  type FieldValues,
  fittingValue,
  oneLineValue,
  parseDeclaration,
  scanTags,
  type Tag,
  typeOfValue,
} from "./template"

/** The first declaration of `$name`, the one that counts. */
function declarationOf(text: string, name: string) {
  for (const tag of scanTags(text)) {
    const declaration = parseDeclaration(tag.body)
    if (declaration && declaration !== "bad" && declaration.name === name) return { tag, declaration }
  }
  return undefined
}

/** A number without an exponent, which a declaration would read as a text. */
function plainNumber(value: number): string {
  const written = String(value)
  if (!written.includes("e")) return written
  return value.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 })
}

/** Where the value of a declaration is in the text: the spaces around it stay outside. */
function valueRange(text: string, tag: Tag, valueAt: number): [number, number] {
  const inner = text.slice(tag.start + 2, tag.end - 2)
  const lead = inner.length - inner.trimStart().length
  const afterSign = inner.slice(lead + valueAt)
  const start = inner.length - afterSign.trimStart().length
  const end = lead + tag.body.length
  // Nothing written after the sign: the value goes after the spaces that follow it
  return [tag.start + 2 + start, tag.start + 2 + Math.max(start, end)]
}

/**
 * The text with `$name` declared with this value: name, label and spacing stay. A text field
 * stays one when the value reads as something else, like "2024". Not declared: the same text.
 */
export function setFieldValue(text: string, name: string, value: string): string {
  const found = declarationOf(text, name)
  if (!found) return text
  const { tag, declaration } = found
  const type = typeOfValue(declaration.value)
  let written = oneLineValue(value)
  if (type === "text" && typeOfValue(written) !== "text") written = AS_TEXT + written
  if (type === "number") {
    const number = fittingValue("number", written)
    if (typeof number === "number") written = plainNumber(number)
  }
  const [start, end] = valueRange(text, tag, declaration.valueAt)
  return text.slice(0, start) + written + text.slice(end)
}

/** An uploaded picture: up to 80 KB of it, which the text has no room for. */
const isPicture = (value: unknown): boolean => typeof value === "string" && value.startsWith("data:")

/**
 * The settings written into the drawing itself: what does not fit its field is left out, as when
 * it is drawn. Uploaded pictures stay apart (`pictureFields`).
 */
export function bakeFields(text: string, fields: FieldValues): string {
  return drawingFields(text).reduce((out, field) => {
    if (!Object.hasOwn(fields, field.name)) return out
    const value = fittingValue(field.type, fields[field.name])
    if (value === undefined || (field.type === "data" && isPicture(value))) return out
    return setFieldValue(out, field.name, typeof value === "number" ? plainNumber(value) : value)
  }, text)
}

/** The settings `bakeFields` leaves apart: the pictures the person uploaded for this drawing. */
export function pictureFields(text: string, fields: FieldValues): FieldValues {
  const pictures = drawingFields(text).flatMap(({ name, type }) => {
    const value = type === "data" && Object.hasOwn(fields, name) ? fittingValue(type, fields[name]) : undefined
    return value !== undefined && isPicture(value) ? [[name, value] as const] : []
  })
  return Object.fromEntries(pictures)
}

/** A real root has attributes: a `<svg>` in a sentence is not one. */
const ROOT = /<svg(?=\s)/
const ANY_ROOT = /<svg(?=[\s/>])/
const PROLOG = /(?:<\?xml\b[^<>]*\?>|<!DOCTYPE\b[^<>]*>)\s*$/i
const FENCE = /^\s*(`{3,}|~{3,})/

/** From the first `<svg` to the last `</svg>`, with what declares it. */
function drawingIn(text: string): string | null {
  let start = text.search(ROOT)
  if (start < 0) start = text.search(ANY_ROOT)
  const close = text.lastIndexOf("</svg>")
  if (start < 0 || close < start) return null
  for (let head = PROLOG.exec(text.slice(0, start)); head; head = PROLOG.exec(text.slice(0, start))) start = head.index
  return text.slice(start, close + "</svg>".length)
}

/** The contents of each closed code block. */
function codeBlocks(text: string): string[] {
  const blocks: string[] = []
  let fence = ""
  let lines: string[] = []
  for (const line of text.split("\n")) {
    const mark = FENCE.exec(line)?.[1]
    if (!fence) {
      if (mark) [fence, lines] = [mark, []]
    } else if (mark?.startsWith(fence) && line.trim() === mark) {
      blocks.push(lines.join("\n"))
      fence = ""
    } else lines.push(line)
  }
  return blocks
}

/**
 * The drawing in what an AI answered, among its words and code fences. A code block with a whole
 * drawing wins over the rest (the largest, when there are more). `null` without one.
 */
export function findDrawing(answer: string): string | null {
  const fenced = codeBlocks(answer)
    .map(drawingIn)
    .filter((drawing): drawing is string => drawing !== null)
  if (fenced.length) return fenced.reduce((largest, drawing) => (drawing.length > largest.length ? drawing : largest))
  return drawingIn(answer)
}

export interface DrawingTag {
  start: number
  end: number
  kind: "value" | "block" | "field"
}

const READS_FIELD = /\$[A-Za-z_]/

/** Each `{{ }}` of the text, for the colors of the code. */
export function drawingTags(text: string): DrawingTag[] {
  return scanTags(text).map(({ start, end, body }) => {
    if (body.startsWith("#") || body.startsWith("/")) return { start, end, kind: "block" }
    // What comes after a `|` is words to write, unless it is the value of a declaration
    const read = parseDeclaration(body) ? body : body.split("|")[0]!
    return { start, end, kind: READS_FIELD.test(read) ? "field" : "value" }
  })
}
