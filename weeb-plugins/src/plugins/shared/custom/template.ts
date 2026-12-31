/** The template language: `{{values}}`, `{{#blocks}}…{{/}}` and `{{$fields}}`. Scanned by hand, so no text can stall it. */
import { MAX_ITEM_IMAGE_BYTES, validImageDataUri } from "../../../utils/image-data-uri"
import { DrawingError, lineAt } from "./drawing-error"
import { evaluate, type Expression, formatted, parseExpression, pathsOf } from "./expression"
import {
  ESTIMATED_LIST_ITEMS,
  MAX_DEPTH,
  MAX_FIELDS,
  MAX_FILL_STEPS,
  MAX_FILLED_CHARS,
  MAX_FILLED_CHARS_WITH_IMAGES,
  MAX_READ_CHARS,
  MAX_REPEATS,
  MAX_TEXT_FIELD_CHARS,
} from "./limits"
import { MarkupContext } from "./markup-context"

export type DrawingValue = string | number | null | undefined
export type DrawingItem = { [field: string]: DrawingValue | DrawingItem[] }
export type DrawingValues = { [variable: string]: DrawingValue | DrawingItem[] }

export type DrawingFieldType = "color" | "number" | "data" | "text"
export interface DrawingField {
  name: string
  label: string
  type: DrawingFieldType
  value: string
}
export type FieldValues = Record<string, string | number>

/** What each list's items have, by the list's name. */
export type ListFields = Readonly<Record<string, readonly string[]>>

/** What a plugin has to fetch: only ever asked whether it has a name. */
export interface DrawingUse {
  /** The plugin's variables it reads, lists included. */
  names: { has(name: string): boolean }
  /** What it reads of the items of a list. */
  fields(list: string): { has(name: string): boolean }
  /** How many items of a list it draws. */
  items(list: string): number
}

/** What one drawing reads: the same, with names that can be listed. */
export interface ReadDrawingUse extends DrawingUse {
  names: ReadonlySet<string>
  fields(list: string): ReadonlySet<string>
}

export interface Tag {
  start: number
  end: number
  /** What is between the braces, trimmed. */
  body: string
}

const NOT_BRACES = /[^{}]*/y

export function scanTags(text: string): Tag[] {
  const tags: Tag[] = []
  let from = 0
  for (let open = text.indexOf("{{", from); open >= 0; open = text.indexOf("{{", from)) {
    NOT_BRACES.lastIndex = open + 2
    NOT_BRACES.exec(text)
    const close = NOT_BRACES.lastIndex
    if (text.startsWith("}}", close)) {
      tags.push({ start: open, end: close + 2, body: text.slice(open + 2, close).trim() })
      from = close + 2
    } else from = open + 1
  }
  return tags
}

interface Declaration {
  name: string
  label?: string
  value: string
  /** Where in the tag's body the value starts, spaces included. */
  valueAt: number
}

const FIELD_NAME = /\$([A-Za-z_]\w*)\s*/y
const OPENING_QUOTE = /["“”]/
const STRAIGHT_CLOSE = /"/g
const CURLY_CLOSE = /[”"]/g
const SPACES = /\s*/y

/** `$name "Label" = value`. `null` when the body only uses a field, `"bad"` when it is neither. */
export function parseDeclaration(body: string): Declaration | "bad" | null {
  FIELD_NAME.lastIndex = 0
  const head = FIELD_NAME.exec(body)
  if (!head) return null
  let at = FIELD_NAME.lastIndex
  let label: string | undefined
  if (OPENING_QUOTE.test(body[at] ?? "")) {
    const closing = body[at] === '"' ? STRAIGHT_CLOSE : CURLY_CLOSE
    closing.lastIndex = at + 1
    const close = closing.exec(body)
    if (!close) return "bad"
    label = body.slice(at + 1, close.index)
    SPACES.lastIndex = close.index + 1
    SPACES.exec(body)
    at = SPACES.lastIndex
  }
  if (body[at] !== "=") return label === undefined ? null : "bad"
  return { name: head[1]!, label, value: body.slice(at + 1).trim(), valueAt: at + 1 }
}

const COLOR = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i
const NUMBER = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/
const DATA = /^@[A-Za-z_]\w*$/

/**
 * An invisible mark before a text that reads as something else, like "2024" or "@me": it stays
 * a text. It is never drawn.
 */
export const AS_TEXT = "\u2060"

export function typeOfValue(value: string): DrawingFieldType {
  return COLOR.test(value) ? "color" : NUMBER.test(value) ? "number" : DATA.test(value) ? "data" : "text"
}

function fieldOf({ name, label, value }: Declaration): DrawingField {
  const written = value.startsWith(AS_TEXT) ? value.slice(AS_TEXT.length) : value
  return { name, label: label || name.replaceAll("_", " "), type: typeOfValue(value), value: written }
}

function declaredIn(tag: Tag): Declaration | null {
  const declaration = parseDeclaration(tag.body)
  return declaration === "bad" ? null : declaration
}

function declaredFields(tags: Tag[]): Map<string, DrawingField> {
  const fields = new Map<string, DrawingField>()
  for (const tag of tags) {
    const declaration = declaredIn(tag)
    if (declaration && !fields.has(declaration.name)) fields.set(declaration.name, fieldOf(declaration))
  }
  return fields
}

/** In order of appearance, one per name. */
export function drawingFields(text: string): DrawingField[] {
  return [...declaredFields(scanTags(text)).values()].slice(0, MAX_FIELDS)
}

export interface Block {
  kind: "block"
  list: string
  limit?: Expression
  body: TemplateNode[]
  at: number
  source: string
}

/** How a value is written: whole, cut at so many letters, or as one of two words. */
interface Written {
  cut?: number
  /** For one thing, and for any other number of them. */
  words?: readonly [string, string]
}

export type TemplateNode =
  | { kind: "text"; text: string; at: number; imageChars: number }
  | ({ kind: "value"; expression: Expression; at: number; source: string } & Written)
  | Block

export interface Template {
  source: string
  nodes: TemplateNode[]
  fields: DrawingField[]
}

const RASTER_DATA = /data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]*/gi
const BLOCK_NAME = /^[A-Za-z_]\w*(?:\.\w+)*$/
const FIRST_WORD = /\S*/y
const CUT = /^\d+$/

function imageChars(text: string): number {
  let total = 0
  for (const match of text.matchAll(RASTER_DATA)) total += match[0].length
  return total
}

interface BlockHead {
  list: string
  limit: string
}

function blockHead(body: string): BlockHead {
  const rest = body.slice(1).trim()
  FIRST_WORD.lastIndex = 0
  const list = FIRST_WORD.exec(rest)![0]
  return { list, limit: rest.slice(list.length).trim() }
}

/** `value`, `value|16` or `value|star|stars`. */
function valueSource(body: string): ({ source: string } & Written) | null {
  const declaration = parseDeclaration(body)
  if (declaration === "bad") return null
  if (declaration) return { source: `$${declaration.name}` }
  const [source = "", first, second, ...more] = body.split("|").map((part) => part.trim())
  if (first === undefined) return { source }
  if (second !== undefined) return more.length ? null : { source, words: [first, second] }
  return CUT.test(first) ? { source, cut: Number(first) } : null
}

export function parseTemplate(text: string): Template {
  const tags = scanTags(text)
  const fields = declaredFields(tags)
  const root: TemplateNode[] = []
  const open: Block[] = []
  let target = root
  let done = 0

  const fail = (code: ConstructorParameters<typeof DrawingError>[0], tag: Tag) =>
    new DrawingError(code, { line: lineAt(text, tag.start), detail: text.slice(tag.start, tag.end) })
  const addText = (until: number) => {
    if (until <= done) return
    const piece = text.slice(done, until)
    target.push({ kind: "text", text: piece, at: done, imageChars: imageChars(piece) })
  }
  const expressionOf = (source: string, tag: Tag) => {
    const expression = parseExpression(source)
    if (!expression) throw fail("bad_expression", tag)
    return expression
  }

  for (const tag of tags) {
    addText(tag.start)
    done = tag.end
    const source = text.slice(tag.start, tag.end)
    if (tag.body.startsWith("#")) {
      const { list, limit } = blockHead(tag.body)
      if (!BLOCK_NAME.test(list)) throw fail("bad_expression", tag)
      if (list === "repeat" && !limit) throw fail("bad_limit", tag)
      if (open.length >= MAX_DEPTH) throw fail("too_deep", tag)
      const block: Block = { kind: "block", list, body: [], at: tag.start, source }
      if (limit) block.limit = expressionOf(limit, tag)
      target.push(block)
      open.push(block)
      target = block.body
    } else if (tag.body.startsWith("/")) {
      const name = tag.body.slice(1).trim()
      const block = open.pop()
      if (!block || (name && name !== block.list)) throw fail("unopened_block", tag)
      target = open.at(-1)?.body ?? root
    } else {
      const value = valueSource(tag.body)
      if (!value) throw fail("bad_expression", tag)
      const { source: written, ...how } = value
      target.push({ kind: "value", expression: expressionOf(written, tag), ...how, at: tag.start, source })
    }
  }
  const unclosed = open.at(-1)
  if (unclosed) {
    throw new DrawingError("unclosed_block", { line: lineAt(text, unclosed.at), detail: unclosed.source })
  }
  addText(text.length)
  if (fields.size > MAX_FIELDS) {
    const extra = [...fields.keys()][MAX_FIELDS]
    throw fail("too_many_fields", tags.find((tag) => declaredIn(tag)?.name === extra)!)
  }
  return { source: text, nodes: root, fields: [...fields.values()] }
}

/** The first `count` characters (code points), without walking the rest. */
function firstCharacters(text: string, count: number): string[] {
  const characters: string[] = []
  for (const character of text) {
    if (characters.length >= count) break
    characters.push(character)
  }
  return characters
}

function cutTo(text: string, limit: number): string {
  if (text.length <= limit) return text
  const characters = firstCharacters(text, limit + 1)
  if (characters.length <= limit) return text
  if (limit < 1) return ""
  return (
    characters
      .slice(0, limit - 1)
      .join("")
      .trimEnd() + "…"
  )
}

function finiteNumber(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined
  if (typeof value !== "string" || !value.trim()) return undefined
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

function own(record: object, key: string): unknown {
  return Object.hasOwn(record, key) ? (record as Record<string, unknown>)[key] : undefined
}

function scalar(value: unknown): string | number | undefined {
  return typeof value === "string" || typeof value === "number" ? value : undefined
}

const LINE_BREAKS = /\r\n|[\n\r\u2028\u2029]/g

/** A typed value as a declaration can hold it: one line, no braces, at most so many letters. */
export function oneLineValue(text: string): string {
  const line = text.replace(LINE_BREAKS, " ").replace(/[{}]/g, "").trim()
  return firstCharacters(line, MAX_TEXT_FIELD_CHARS).join("").trimEnd()
}

/** What a person puts in place of a variable's value: a color, or a picture they uploaded. */
function replacementOf(given: unknown): string | undefined {
  if (typeof given !== "string") return undefined
  return COLOR.test(given) ? given : (validImageDataUri(given, MAX_ITEM_IMAGE_BYTES) ?? undefined)
}

/** What the person set, as a field of this type takes it; `undefined` when it does not fit. */
export function fittingValue(type: DrawingFieldType, theirs: unknown): string | number | undefined {
  if (type === "number") return finiteNumber(theirs)
  if (type === "color") return typeof theirs === "string" && COLOR.test(theirs) ? theirs : undefined
  if (type === "data") return typeof theirs === "string" && DATA.test(theirs) ? theirs : replacementOf(theirs)
  return typeof theirs === "string" || finiteNumber(theirs) !== undefined ? oneLineValue(String(theirs)) : undefined
}

/** The value of each field: the person's when it fits the declared type, else the declared one. */
function fieldValue(field: DrawingField, given: FieldValues, values: DrawingValues): string | number | undefined {
  const theirs = fittingValue(field.type, own(given, field.name))
  if (field.type === "data") {
    const chosen = typeof theirs === "string" && DATA.test(theirs) ? scalar(own(values, theirs.slice(1))) : theirs
    return chosen ?? scalar(own(values, field.value.slice(1)))
  }
  if (theirs !== undefined) return theirs
  if (field.type === "number") return Number(field.value)
  return firstCharacters(field.value, MAX_TEXT_FIELD_CHARS).join("")
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }

/** A value in CSS stays one value: it cannot end a declaration, a string, a rule or a comment. */
function withoutCssStructure(value: string): string {
  return value.replace(/[;{}\\"'<>@]/g, "").replace(/\/+(\*?)/g, (slashes, star: string) => (star ? "*" : slashes))
}

interface Frame {
  item: unknown
  isItem: boolean
  index: number
  total: number
}

function isRecord(value: unknown): value is object {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

const LOOP_NAMES: Record<string, (frame: Frame) => number> = {
  i: (frame) => frame.index,
  n: (frame) => frame.index + 1,
  total: (frame) => frame.total,
}

const INDEX = /^\d+$/

/** A place in what a reader reads where the person's data was asked for, and whether there was any. */
export interface WrittenData {
  at: number
  found: boolean
}

export interface Filled {
  text: string
  missing: string[]
  /** In the order of `text`. */
  written: WrittenData[]
  /** Where in the template the character at this offset of `text` came from. */
  templateOffset(offset: number): number
}

interface Segment {
  out: number
  at: number
  isStatic: boolean
}

class Filling {
  private readonly chunks: string[] = []
  private readonly segments: Segment[] = []
  private readonly frames: Frame[] = []
  private readonly missing = new Set<string>()
  private readonly written: WrittenData[] = []
  /** What a drawing sets by itself: colors, numbers and texts, but not a choice of data. */
  private readonly settings = new Set<string>()
  private readonly context = new MarkupContext()
  private readonly fields = new Map<string, string | number | undefined>()
  private readonly images = new Map<string, boolean>()
  private length = 0
  private imageLength = 0
  private repeats = 0
  private steps = 0
  private readChars = 0

  constructor(
    private readonly template: Template,
    private readonly values: DrawingValues,
    given: FieldValues
  ) {
    for (const field of template.fields) {
      this.fields.set(`$${field.name}`, fieldValue(field, given, values))
      if (field.type !== "data") this.settings.add(`$${field.name}`)
    }
  }

  run(): Filled {
    this.fill(this.template.nodes)
    const segments = this.segments
    return {
      text: this.chunks.join(""),
      missing: [...this.missing],
      written: this.written,
      templateOffset(offset: number): number {
        let low = 0
        let high = segments.length - 1
        while (low < high) {
          const middle = (low + high + 1) >> 1
          if (segments[middle]!.out <= offset) low = middle
          else high = middle - 1
        }
        const segment = segments[low]
        if (!segment) return 0
        return segment.isStatic ? segment.at + Math.max(0, offset - segment.out) : segment.at
      },
    }
  }

  private error(code: ConstructorParameters<typeof DrawingError>[0], at: number, detail?: string): DrawingError {
    return new DrawingError(code, { line: lineAt(this.template.source, at), detail })
  }

  private step(at: number): void {
    if (++this.steps > MAX_FILL_STEPS) throw this.error("too_large", at)
  }

  private write(chunk: string, images: number, at: number, isStatic: boolean): void {
    if (!chunk) return
    this.segments.push({ out: this.length, at, isStatic })
    this.chunks.push(chunk)
    this.length += chunk.length
    this.imageLength += images
    if (this.length > MAX_FILLED_CHARS_WITH_IMAGES || this.length - this.imageLength > MAX_FILLED_CHARS) {
      throw this.error("too_large", at)
    }
  }

  private fill(nodes: TemplateNode[]): void {
    for (const node of nodes) {
      this.step(node.at)
      if (node.kind === "text") {
        this.write(node.text, node.imageChars, node.at, true)
        this.context.feed(node.text)
      } else if (node.kind === "value") this.value(node)
      else this.block(node)
    }
  }

  private value(node: Extract<TemplateNode, { kind: "value" }>): void {
    const value = evaluate(node.expression, (path) => this.read(path, node.at))
    const word = value === undefined ? undefined : node.words?.[Number(value) === 1 ? 0 : 1]
    const result = node.words ? word : value
    const where = this.context.where
    if (where === "text") this.noteData(node.expression)
    let text = formatted(result, where === "text")
    if (node.cut !== undefined) text = cutTo(text, node.cut)
    if (where === "css" && typeof result === "string") text = withoutCssStructure(text)
    const isImage = this.isImage(text)
    const escaped = this.context.inCdata
      ? text.replaceAll(">", "]]>&gt;<![CDATA[")
      : text.replace(/[&<>"']/g, (c) => ESCAPES[c]!)
    this.write(escaped, isImage ? escaped.length : 0, node.at, false)
  }

  private noteData(expression: Expression): void {
    const data = pathsOf(expression).filter((path) => !this.settings.has(path) && !this.isCounter(path))
    if (data.length) this.written.push({ at: this.length, found: data.some((path) => this.has(path)) })
  }

  private isCounter(path: string): boolean {
    return this.frames.length > 0 && Object.hasOwn(LOOP_NAMES, path)
  }

  private has(path: string): boolean {
    const value = scalar(path.startsWith("$") ? this.fields.get(path) : this.lookup(path))
    return value !== undefined && value !== ""
  }

  private isImage(text: string): boolean {
    if (!text.startsWith("data:image/")) return false
    let known = this.images.get(text)
    if (known === undefined) {
      known = imageChars(text) === text.length
      this.images.set(text, known)
    }
    return known
  }

  private block(node: Block): void {
    const limit = node.limit ? this.limitOf(node) : Infinity
    let items: unknown[] | undefined
    if (node.list !== "repeat") {
      const list = this.lookup(node.list)
      if (!Array.isArray(list)) {
        this.missing.add(node.list)
        if (this.context.where === "text") this.written.push({ at: this.length, found: false })
        return
      }
      items = list
    }
    const count = Math.floor(items ? Math.min(items.length, limit) : limit)
    this.repeats += count
    if (this.repeats > MAX_REPEATS) throw this.error("too_many_repeats", node.at, node.source)
    for (let index = 0; index < count; index++) {
      this.step(node.at)
      this.frames.push({ item: items?.[index], isItem: items !== undefined, index, total: count })
      this.fill(node.body)
      this.frames.pop()
    }
  }

  private limitOf(node: Block): number {
    const value = evaluate(node.limit!, (path) => this.read(path, node.at))
    const limit = value === undefined ? 0 : Number(value)
    if (!isLimit(limit)) throw this.error("bad_limit", node.at, node.source)
    return limit
  }

  private read(path: string, at: number): string | number | undefined {
    const value = scalar(path.startsWith("$") ? this.fields.get(path) : this.lookup(path))
    if (value === undefined) this.missing.add(path)
    if (typeof value === "string") {
      this.readChars += value.length
      if (this.readChars > MAX_READ_CHARS) throw this.error("too_large", at)
    }
    return value
  }

  private lookup(path: string): unknown {
    const [head = "", ...rest] = path.split(".")
    let value = this.first(head)
    for (const step of rest) {
      if (Array.isArray(value)) value = INDEX.test(step) ? own(value, String(Number(step) - 1)) : undefined
      else value = isRecord(value) ? own(value, step) : undefined
    }
    return value
  }

  /** Inner names win: the item's fields, then `i n total`, then whatever is outside. */
  private first(name: string): unknown {
    for (let depth = this.frames.length - 1; depth >= 0; depth--) {
      const frame = this.frames[depth]!
      if (isRecord(frame.item)) {
        if (Object.hasOwn(frame.item, name)) return own(frame.item, name)
      } else if (frame.isItem && name === "value") return frame.item
      if (Object.hasOwn(LOOP_NAMES, name)) return LOOP_NAMES[name]!(frame)
    }
    return own(this.values, name)
  }
}

export function fillTemplate(template: Template, values: DrawingValues, fields: FieldValues = {}): Filled {
  return new Filling(template, values, fields).run()
}

/** A limit known without data: made of numbers and number fields only. */
function constantLimit(
  limit: Expression,
  fields: ReadonlyMap<string, DrawingField>,
  given: FieldValues
): number | undefined {
  const known = (path: string) => {
    const field = path.startsWith("$") ? fields.get(path.slice(1)) : undefined
    return field?.type === "number" ? (finiteNumber(own(given, field.name)) ?? Number(field.value)) : undefined
  }
  return pathsOf(limit).some((path) => known(path) === undefined) ? undefined : Number(evaluate(limit, known))
}

const isLimit = (limit: number) => limit >= 0

/** Refuses, without data, loops that would repeat too much with these settings. */
export function checkRepeats(template: Template, given: FieldValues): void {
  const fields = new Map(template.fields.map((field) => [field.name, field]))
  let total = 0
  const walk = (nodes: TemplateNode[], times: number) => {
    for (const node of nodes) {
      if (node.kind !== "block") continue
      const at = () => ({ line: lineAt(template.source, node.at), detail: node.source })
      const isList = node.list !== "repeat"
      const supposed = isList ? ESTIMATED_LIST_ITEMS : 1
      const limit = node.limit ? (constantLimit(node.limit, fields, given) ?? supposed) : supposed
      if (!isLimit(limit)) throw new DrawingError("bad_limit", at())
      // The limit of a list is not how many items it has
      const inside = times * Math.floor(isList ? Math.min(limit, supposed) : limit)
      total += inside
      if (total > MAX_REPEATS) throw new DrawingError("too_many_repeats", at())
      walk(node.body, inside)
    }
  }
  walk(template.nodes, 1)
}

const NOT_DATA = new Set(["i", "n", "total", "repeat"])

/**
 * What a drawing reads, so that a plugin fetches only that. `lists` tells a field of an item from
 * a variable of the same name: without it, every name inside a block may be either.
 */
export function drawingUse(text: string, fields: FieldValues = {}, lists: ListFields = {}): ReadDrawingUse {
  const tags = scanTags(text)
  const declared = declaredFields(tags)
  const names = new Set<string>()
  const most = new Map<string, number>()
  const read = new Map<string, Set<string>>()
  /** The lists whose blocks are open, the innermost last. */
  const open: string[] = []

  const atLeast = (list: string, count: number) => most.set(list, Math.max(most.get(list) ?? 0, count))
  const readOf = (list: string, field: string) => read.set(list, (read.get(list) ?? new Set()).add(field))
  /** The name is looked for where the drawing would find it: the item, the loop, the plugin. */
  const see = (path: string) => {
    if (path.startsWith("$")) return
    const [name = "", index, field] = path.split(".")
    const owner = [...open].reverse().find((list) => Object.hasOwn(lists, list) && lists[list]!.includes(name))
    if (owner !== undefined) return void readOf(owner, name)
    if (NOT_DATA.has(name)) return
    names.add(name)
    if (index === undefined || !INDEX.test(index)) return
    atLeast(name, Number(index))
    if (field !== undefined) readOf(name, field)
  }
  const seeAll = (expression: Expression | null) => expression && pathsOf(expression).forEach(see)

  for (const tag of tags) {
    if (tag.body.startsWith("/")) open.pop()
    else if (tag.body.startsWith("#")) {
      const { list, limit } = blockHead(tag.body)
      const expression = limit ? parseExpression(limit) : null
      seeAll(expression)
      open.push(list)
      if (list === "repeat" || !BLOCK_NAME.test(list)) continue
      see(list)
      const count = expression ? constantLimit(expression, declared, fields) : undefined
      atLeast(list, count === undefined ? Infinity : isLimit(count) ? Math.floor(count) : 0)
    } else {
      const value = valueSource(tag.body)
      seeAll(value && parseExpression(value.source))
    }
  }
  for (const field of declared.values()) {
    if (field.type !== "data") continue
    const theirs = own(fields, field.name)
    // Their own color or picture takes the variable's place: nothing of it is read
    if (replacementOf(theirs) !== undefined) continue
    names.add(field.value.slice(1))
    if (typeof theirs === "string" && DATA.test(theirs)) names.add(theirs.slice(1))
  }
  return { names, fields: (list) => read.get(list) ?? new Set(), items: (list) => most.get(list) ?? 0 }
}
