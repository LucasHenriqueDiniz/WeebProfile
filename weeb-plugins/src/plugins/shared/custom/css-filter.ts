/**
 * CSS by allow list: stylesheets, declaration lists and single values are read as tokens and
 * written again from what was understood. Every selector, id, class and animation name is kept
 * inside the drawing's scope.
 */
import { type Token, tokenizeCss } from "./css-tokens"
import { MAX_CSS_DEPTH, MAX_CSS_NESTING } from "./limits"
import {
  CSS_FUNCTIONS,
  CSS_PROPERTIES,
  CSS_PROPERTY_FAMILY,
  NTH_PSEUDO_FUNCTIONS,
  PSEUDO_CLASSES,
  SELECTOR_PSEUDO_FUNCTIONS,
} from "./svg-names"

export interface RemovedPart {
  kind: "element" | "attribute" | "link" | "css"
  name: string
}

export interface CssContext {
  scope: string
  /** Animation names the drawing declares. */
  keyframes: ReadonlySet<string>
  report(part: RemovedPart): void
  /** A `url(#id)` that was written, with the property that holds it. */
  ref(id: string, property: string): void
}

/** What the last compound of a selector asks of an element, and what matching it makes it paint. */
export interface PaintRule {
  type?: string
  ids: string[]
  classes: string[]
  refs: { id: string; property: string }[]
}

/**
 * An id or class as written in the card: kept apart from other drawings, and safe to quote anywhere.
 * With no dash of ours: in `begin="fish.end"` a browser reads one as a minus, and nothing starts.
 */
export function scopedName(scope: string, name: string): string {
  return `${scope}__${name.replace(/[^A-Za-z0-9_\-.:\u0080-\ud7ff\ue000-\ufffd]/g, "_")}`
}

interface Group {
  type: "group"
  open: "(" | "[" | "{" | "function"
  name: string
  children: Component[]
  start: number
  end: number
}

type Component = Token | Group

const CLOSERS = { "(": ")", "[": "]", "{": "}", function: ")" }

function isGroup(component: Component | undefined, open?: Group["open"]): component is Group {
  return component?.type === "group" && (open === undefined || component.open === open)
}

/** Tokens into nested groups, without recursion. Nesting past the cap becomes `bad`. */
function components(css: string): Component[] {
  const top: Component[] = []
  const stack: Group[] = []
  let skipped = 0
  for (const token of tokenizeCss(css)) {
    const into = stack.at(-1)?.children ?? top
    if (token.type === "open" || token.type === "function") {
      if (stack.length >= MAX_CSS_DEPTH) {
        skipped++
        into.push({ ...token, type: "bad" })
        continue
      }
      const open = token.type === "function" ? "function" : (token.value as "(" | "[" | "{")
      const group: Group = { type: "group", open, name: token.value, children: [], start: token.start, end: css.length }
      into.push(group)
      stack.push(group)
    } else if (token.type === "close" && skipped > 0) {
      skipped--
      into.push({ ...token, type: "bad" })
    } else if (token.type === "close" && stack.length && token.value === CLOSERS[stack.at(-1)!.open]) {
      stack.pop()!.end = token.end
    } else into.push(token)
  }
  return top
}

/** Where a `{{ }}` was, when a drawing is checked before it is stored. */
const MASK = /^\ue000+$/

const isBlank = (component: Component) =>
  component.type === "space" || (component.type === "ident" && MASK.test(component.value))

interface AtRule {
  kind: "at"
  name: string
  prelude: Component[]
  block?: Group
  start: number
  end: number
}

interface Qualified {
  kind: "rule"
  prelude: Component[]
  block?: Group
  start: number
  end: number
}

interface Declaration {
  kind: "declaration"
  name: string
  value: Component[]
  start: number
  end: number
}

function atRule(list: Component[], from: number): { rule: AtRule; next: number } {
  const head = list[from] as Token
  let at = from + 1
  while (at < list.length && list[at]!.type !== "semicolon" && !isGroup(list[at], "{")) at++
  const last = list[at]
  const block = isGroup(last, "{") ? last : undefined
  const prelude = list.slice(from + 1, at)
  const end = (last ?? list[at - 1]!).end
  return { rule: { kind: "at", name: head.value, prelude, block, start: head.start, end }, next: at + 1 }
}

function qualified(list: Component[], from: number, to: number): Qualified {
  const last = list[to]
  const block = isGroup(last, "{") ? last : undefined
  const end = (block ?? list[to - 1]!).end
  return { kind: "rule", prelude: list.slice(from, to), block, start: list[from]!.start, end }
}

function parseRules(list: Component[]): (AtRule | Qualified)[] {
  const rules: (AtRule | Qualified)[] = []
  let at = 0
  while (at < list.length) {
    const first = list[at]!
    if (isBlank(first) || first.type === "cdo") at++
    else if (first.type === "at") {
      const { rule, next } = atRule(list, at)
      rules.push(rule)
      at = next
    } else {
      let to = at
      while (to < list.length && !isGroup(list[to], "{")) to++
      rules.push(qualified(list, at, to))
      at = to + 1
    }
  }
  return rules
}

/** The colon of `name: value`, or -1. */
function colonAfter(list: Component[], from: number): number {
  if (list[from]?.type !== "ident") return -1
  let at = from + 1
  while (list[at]?.type === "space") at++
  return list[at]?.type === "colon" ? at : -1
}

/** A block's content: declarations, and the rules and leftovers found among them. */
function parseContents(list: Component[]): (AtRule | Qualified | Declaration)[] {
  const items: (AtRule | Qualified | Declaration)[] = []
  let at = 0
  while (at < list.length) {
    const first = list[at]!
    if (isBlank(first) || first.type === "semicolon" || first.type === "cdo") {
      at++
      continue
    }
    if (first.type === "at") {
      const { rule, next } = atRule(list, at)
      items.push(rule)
      at = next
      continue
    }
    const colon = colonAfter(list, at)
    const custom = colon >= 0 && (first as Token).value.startsWith("--")
    let to = at
    while (to < list.length && list[to]!.type !== "semicolon" && (custom || !isGroup(list[to], "{"))) to++
    if (isGroup(list[to], "{")) {
      items.push(qualified(list, at, to))
    } else if (colon >= 0) {
      const name = (first as Token).value
      const end = list[to - 1]!.end
      items.push({ kind: "declaration", name, value: list.slice(colon + 1, to), start: first.start, end })
    } else items.push(qualified(list, at, to))
    at = to + 1
  }
  return items
}

interface DangerOptions {
  /** Whether unknown functions count, as they do in values but not in selectors. */
  functions: boolean
  /** Comparisons as in `@media (width<height)` are not markup. */
  comparisons?: boolean
  masked: boolean
}

const link = (name: string): RemovedPart => ({ kind: "link", name: name.slice(0, 80) })
const css = (name: string): RemovedPart => ({ kind: "css", name: name.slice(0, 80) })

const LOCAL_URL = /^#[^\s"'()<>\\]+$/

/** With a `{{ }}` in it, only what could never become an address outside the drawing. */
const UNFILLED_LOCAL = /^#?[^:/#\s"'()<>\\]*$/

/** What is written around the `{{ }}`s of a template being checked. */
const withoutMask = (text: string) => text.replaceAll("\ue000", "")

function isSafeUrl(url: string, masked: boolean): boolean {
  if (LOCAL_URL.test(url)) return true
  if (!masked || !url.includes("\ue000")) return false
  const written = withoutMask(url)
  return LOCAL_URL.test(written) || UNFILLED_LOCAL.test(written)
}

/** The address of `url("…")`, or `null` when it is not just one string. */
function quotedUrl(group: Group): string | null {
  const args = group.children.filter((child) => child.type !== "space")
  const [only] = args
  return args.length === 1 && only?.type === "string" ? only.value : null
}

// Control characters and spaces are dropped from an address before its scheme is read
// eslint-disable-next-line no-control-regex
const IGNORED_IN_ADDRESS = /[\u0000- ]/g

const holdsScript = (text: string) => text.replace(IGNORED_IN_ADDRESS, "").toLowerCase().includes("javascript:")

/** What would load, run or pass for markup, anywhere in these components. */
function findDanger(list: Component[], options: DangerOptions): RemovedPart | null {
  for (let at = 0; at < list.length; at++) {
    const part = list[at]!
    const danger = dangerOf(part, list[at + 1], options)
    if (danger) return danger
    if (isGroup(part)) {
      const inside = findDanger(part.children, options)
      if (inside) return inside
    }
  }
  return null
}

function dangerOf(part: Component, after: Component | undefined, options: DangerOptions): RemovedPart | null {
  if (part.type === "group") {
    if (part.open !== "function") return null
    // A name with a `{{ }}` in it is judged by the rest of it, and the drawing is filtered again once filled
    const name = (options.masked ? withoutMask(part.name) : part.name).toLowerCase()
    if (name === "url") {
      const url = quotedUrl(part)
      return url !== null && isSafeUrl(url, options.masked) ? null : link(url ?? "url()")
    }
    if (part.name.includes("<")) return css("<")
    const known = CSS_FUNCTIONS.has(name) || (options.masked && name === "")
    return options.functions && !known ? css(name) : null
  }
  if (part.type === "url") return isSafeUrl(part.value, options.masked) ? null : link(part.value)
  if (part.type === "bad") return css(part.value)
  if (part.value.includes("<") && ["string", "ident", "hash", "at", "function"].includes(part.type)) return css("<")
  if (part.unit?.includes("<")) return css("<")
  if (part.type === "string") return holdsScript(part.value) ? link(part.value) : null
  if (part.type === "ident" && part.value.toLowerCase() === "javascript" && after?.type === "colon") {
    return link("javascript:")
  }
  if (part.type === "delim" && part.value === "<" && after) {
    const slash = after.type === "delim" && after.value === "/"
    if (slash || (!options.comparisons && after.type === "ident")) return css("<")
  }
  return null
}

/** A selector or a query loads nothing by calling a function, but may still hold an address or markup. */
function preludeDanger(rule: AtRule | Qualified, masked: boolean): RemovedPart | null {
  return findDanger(rule.prelude, { functions: false, comparisons: rule.kind === "at", masked })
}

function escapeCharacter(character: string): string {
  const code = character.codePointAt(0)!
  return code < 0x20 || code === 0x7f ? `\\${code.toString(16)} ` : `\\${character}`
}

const escapeName = (name: string) => name.replace(/[^A-Za-z0-9_\-\u0080-\uffff]/g, escapeCharacter)

function escapeIdent(name: string): string {
  if (name === "-") return "\\-"
  const escaped = escapeName(name)
  return escaped.replace(/^(-?)(\d)/, (_, dash: string, digit: string) => `${dash}\\3${digit} `)
}

/** A unit starting with `e` and a digit would be read back as an exponent. */
const escapeUnit = (unit: string) =>
  escapeIdent(unit).replace(/^[eE](?=-?\d)/, (e) => `\\${e.charCodeAt(0).toString(16)} `)

// Control characters are written as CSS escapes
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/g

const quoted = (text: string) => `"${text.replace(/["\\]/g, "\\$&").replace(CONTROL, escapeCharacter)}"`

/** Thrown when a value holds something that is not on the allow list. */
class Rejected {}

/** Joins written components, with one space where there was any and none around commas. */
class Writer {
  private text = ""
  private space = false
  // Kept apart: looking at the end of a growing string flattens it every time
  private afterComma = false

  gap(): void {
    this.space = true
  }

  add(piece: string): void {
    if (this.space && this.text && piece !== "," && !this.afterComma) this.text += " "
    this.space = false
    this.afterComma = piece === ","
    this.text += piece
  }

  toString(): string {
    return this.text
  }
}

/** The words of `animation` that set something else, by what they set. */
const ANIMATION_WORDS = new Map(
  Object.entries({
    timing: "linear ease ease-in ease-out ease-in-out step-start step-end",
    count: "infinite",
    direction: "normal reverse alternate alternate-reverse",
    fill: "none forwards backwards both",
    state: "running paused",
  }).flatMap(([sets, words]) => words.split(" ").map((word) => [word, sets] as const))
)

/**
 * Which word of an animation is its name: like a browser, each thing the shorthand sets takes the
 * first word that fits it. `animation: linear 1s linear` runs the animation called "linear".
 */
class AnimationNames {
  private readonly set = new Set<string>()

  constructor(
    private readonly context: CssContext,
    private readonly shorthand: boolean
  ) {}

  /** After a comma comes another animation. */
  next(): void {
    this.set.clear()
  }

  takes(what: "timing" | "count"): void {
    this.set.add(what)
  }

  word(value: string): string {
    const sets = this.shorthand ? ANIMATION_WORDS.get(value.toLowerCase()) : undefined
    if (sets === undefined || this.set.has(sets)) return this.name(value)
    this.set.add(sets)
    return value
  }

  name(value: string): string {
    return this.context.keyframes.has(value) ? scopedName(this.context.scope, value) : value
  }
}

interface ValueOptions {
  context: CssContext
  property: string
  /** How this value may name an animation. A custom property may be the whole `animation` of a rule. */
  animation?: "name" | "shorthand"
}

function animationIn(property: string): ValueOptions["animation"] {
  if (property.startsWith("--")) return "shorthand"
  const [, name] = /^(?:-webkit-)?animation(-name)?$/.exec(property) ?? []
  return name ? "name" : /^(?:-webkit-)?animation$/.test(property) ? "shorthand" : undefined
}

function localUrl(url: string, { context, property }: ValueOptions): string {
  if (!LOCAL_URL.test(url)) throw new Rejected()
  const id = scopedName(context.scope, url.slice(1))
  context.ref(id, property)
  return `url(#${id})`
}

const VALUE_DELIMS = "+-*/.%"

function writeValue(list: Component[], options: ValueOptions, inFunction: boolean): string {
  const out = new Writer()
  const names = options.animation && new AnimationNames(options.context, options.animation === "shorthand")
  for (const [at, part] of list.entries()) {
    const previous = list[at - 1]
    switch (part.type) {
      case "space":
        out.gap()
        break
      case "comma":
        names?.next()
        out.add(",")
        break
      case "ident":
        out.add(escapeIdent(names?.word(part.value) ?? part.value))
        break
      case "string":
        out.add(quoted(names?.name(part.value) ?? part.value))
        break
      case "number":
        names?.takes("count")
        out.add(part.value)
        break
      case "percentage":
        out.add(`${part.value}%`)
        break
      case "dimension":
        out.add(part.value + escapeUnit(part.unit!))
        break
      case "hash":
        out.add(`#${escapeName(part.value)}`)
        break
      case "url":
        out.add(localUrl(part.value, options))
        break
      case "delim":
        if (!VALUE_DELIMS.includes(part.value)) throw new Rejected()
        out.add(part.value)
        break
      case "group":
        // Right after a word or a number, a parenthesis would read like a call
        if (part.open === "(" && !["space", "comma", "delim", undefined].includes(previous?.type)) throw new Rejected()
        if (isVariable(part)) out.add(writeGroup(part, options, inFunction))
        else {
          // `steps(2, end)` and the like: no word in one is the name of an animation
          names?.takes("timing")
          out.add(writeGroup(part, { ...options, animation: undefined }, inFunction))
        }
        break
      default:
        throw new Rejected()
    }
  }
  return out.toString()
}

const isVariable = (group: Group) => group.open === "function" && group.name.toLowerCase() === "var"

function writeGroup(group: Group, options: ValueOptions, inFunction: boolean): string {
  if (group.open === "(" && inFunction) return `(${writeValue(group.children, options, true)})`
  if (group.open !== "function") throw new Rejected()
  if (group.name.toLowerCase() === "url") return localUrl(quotedUrl(group) ?? "", options)
  return `${escapeIdent(group.name)}(${writeValue(group.children, options, true)})`
}

/** Takes `!important` off the end of a value. */
function splitImportant(value: Component[]): { value: Component[]; important: boolean } {
  const solid = value.map((part, at) => ({ part, at })).filter(({ part }) => part.type !== "space")
  const bang = solid.at(-2)
  const word = solid.at(-1)
  const important =
    bang?.part.type === "delim" &&
    bang.part.value === "!" &&
    word?.part.type === "ident" &&
    word.part.value.toLowerCase() === "important"
  return important ? { value: value.slice(0, bang.at), important } : { value, important: false }
}

/** `null` when it is rejected; what is worth telling is reported. */
function safeValue(list: Component[], context: CssContext, property: string): string | null {
  const danger = findDanger(list, { functions: true, masked: false })
  if (danger) {
    context.report(danger)
    return null
  }
  try {
    return writeValue(list, { context, property, animation: animationIn(property) }, false) || null
  } catch (error) {
    if (error instanceof Rejected) return null
    throw error
  }
}

function writeDeclaration(declaration: Declaration, context: CssContext): string | null {
  const custom = declaration.name.startsWith("--")
  const property = custom ? declaration.name : declaration.name.toLowerCase()
  const base = property.replace(/^-webkit-/, "")
  if (declaration.name.includes("<")) {
    context.report(css("<"))
    return null
  }
  if (!custom && !CSS_PROPERTIES.has(base) && !CSS_PROPERTY_FAMILY.test(base)) return null
  const { value, important } = splitImportant(declaration.value)
  const written = safeValue(value, context, property)
  if (written === null) return null
  // Animations must stay weaker than the reduced-motion rule added to every drawing
  const bang = important && !base.startsWith("animation") ? "!important" : ""
  return `${custom ? escapeIdent(property) : property}:${written}${bang}`
}

function writeDeclarations(list: Component[], context: CssContext): string {
  const written: string[] = []
  for (const item of parseContents(list)) {
    if (item.kind === "declaration") {
      const declaration = writeDeclaration(item, context)
      if (declaration) written.push(declaration)
    } else context.report(css(item.kind === "at" ? `@${item.name}` : "nested rule"))
  }
  return written.join(";")
}

class BadSelector {
  constructor(readonly name = "selector") {}
}

interface Compound {
  text: string
  rule: PaintRule
}

function splitOnCommas(list: Component[]): Component[][] {
  const parts: Component[][] = [[]]
  for (const part of list) {
    if (part.type === "comma") parts.push([])
    else parts.at(-1)!.push(part)
  }
  return parts
}

const PSEUDO_ELEMENTS = new Set(["before", "after", "first-line", "first-letter"])
const NTH = /^(?:odd|even|[+-]?\d*n(?: ?[+-] ?\d+)?|[+-]?\d+)$/

/** What `[id^="fish-"]` looks for, as the ids and classes of the card are written. */
function scopedAttributeValue(matcher: string, value: string, scope: string): string {
  const words = value.split(/\s+/).filter(Boolean)
  if (matcher === "") return words.map((word) => scopedName(scope, word)).join(" ")
  // These look at the end or the middle, which stay as they were; one that matches nothing goes on doing so
  if (matcher === "$" || matcher === "*" || words.length !== 1) return value
  return scopedName(scope, value)
}

function writeAttributeSelector(group: Group, scope: string): string {
  const parts = group.children.filter((part) => part.type !== "space")
  const [name, ...rest] = parts
  if (name?.type !== "ident") throw new BadSelector()
  if (!rest.length) return `[${escapeIdent(name.value)}]`
  const head = rest[0]
  let matcher = ""
  if (head?.type === "delim" && "~|^$*".includes(head.value)) {
    matcher = head.value
    rest.shift()
  }
  const [equals, value, flag, ...more] = rest
  const isEquals = equals?.type === "delim" && equals.value === "="
  const isValue = value?.type === "ident" || value?.type === "string"
  const isFlag = !flag || (flag.type === "ident" && /^[is]$/i.test(flag.value))
  if (!isEquals || !isValue || !isFlag || more.length) throw new BadSelector()
  const suffix = flag ? ` ${(flag as Token).value}` : ""
  const isScoped = name.value === "id" || name.value === "class"
  const wanted = isScoped ? scopedAttributeValue(matcher, value.value, scope) : value.value
  return `[${escapeIdent(name.value)}${matcher}=${quoted(wanted)}${suffix}]`
}

function writeNth(group: Group, scope: string): string {
  const of = group.children.findIndex((part) => part.type === "ident" && part.value.toLowerCase() === "of")
  const counted = of < 0 ? group.children : group.children.slice(0, of)
  const formula = counted
    .map((part) => {
      if (part.type === "space" || part.type === "number" || part.type === "ident") return part.value
      if (part.type === "dimension") return part.value + part.unit!
      if (part.type === "delim" && part.value === "+") return "+"
      throw new BadSelector()
    })
    .join("")
    .trim()
    .toLowerCase()
  if (formula.length > 30 || !NTH.test(formula)) throw new BadSelector()
  if (of < 0) return formula
  return `${formula} of ${writeSelectorList(group.children.slice(of + 1), scope)}`
}

function writePseudo(part: Component | undefined, scope: string, rule: PaintRule): string {
  if (part?.type === "ident") {
    const name = part.value.toLowerCase()
    if (name === "root") {
      rule.classes.push(scope)
      return `.${scope}`
    }
    if (PSEUDO_CLASSES.has(name)) return `:${name}`
    throw new BadSelector(PSEUDO_ELEMENTS.has(name) ? `::${name}` : `:${name}`)
  }
  if (!isGroup(part, "function")) throw new BadSelector("::")
  const name = part.name.toLowerCase()
  if (SELECTOR_PSEUDO_FUNCTIONS.has(name)) return `:${name}(${writeSelectorList(part.children, scope, name === "has")})`
  if (NTH_PSEUDO_FUNCTIONS.has(name)) return `:${name}(${writeNth(part, scope)})`
  throw new BadSelector(`:${name}`)
}

/** One compound selector starting at `from`: `rect.a#b:hover`. */
function writeCompound(list: Component[], from: number, scope: string): { compound: Compound; next: number } {
  const rule: PaintRule = { ids: [], classes: [], refs: [] }
  let text = ""
  let at = from
  const first = list[at]
  if (first?.type === "ident") {
    text = escapeIdent(first.value)
    rule.type = first.value
    at++
  } else if (first?.type === "delim" && first.value === "*") {
    text = "*"
    at++
  }
  for (;;) {
    const part = list[at]
    if (part?.type === "hash" && part.isId) {
      const id = scopedName(scope, part.value)
      rule.ids.push(id)
      text += `#${escapeIdent(id)}`
    } else if (part?.type === "delim" && part.value === ".") {
      const name = list[++at]
      if (name?.type !== "ident") throw new BadSelector()
      const className = scopedName(scope, name.value)
      rule.classes.push(className)
      text += `.${escapeIdent(className)}`
    } else if (isGroup(part, "[")) text += writeAttributeSelector(part, scope)
    else if (part?.type === "colon") text += writePseudo(list[++at], scope, rule)
    else break
    at++
  }
  if (!text) throw new BadSelector()
  return { compound: { text, rule }, next: at }
}

const isCombinator = (part: Component | undefined): part is Token =>
  part?.type === "delim" && ">+~".includes(part.value)

/** `relative`: it may start with a combinator, as in `:has(> rect)`. */
function writeComplex(parts: Component[], scope: string, relative = false): Compound {
  // A comment separates nothing here: `.a/**/.b` is one element
  const list = parts.filter((part) => part.type !== "space" || part.value)
  let at = 0
  const skipSpaces = () => {
    const before = at
    while (list[at]?.type === "space") at++
    return at > before
  }
  let text = ""
  skipSpaces()
  const first = list[at]
  if (relative && isCombinator(first)) {
    text = first.value
    at++
    skipSpaces()
  }
  for (;;) {
    const { compound, next } = writeCompound(list, at, scope)
    at = next
    text += compound.text
    const spaced = skipSpaces()
    const part = list[at]
    if (!part) return { text, rule: compound.rule }
    if (isCombinator(part)) {
      text += part.value
      at++
      skipSpaces()
    } else if (spaced) text += " "
    else throw new BadSelector()
  }
}

function writeSelectorList(list: Component[], scope: string, relative = false): string {
  return splitOnCommas(list)
    .map((selector) => writeComplex(selector, scope, relative).text)
    .join(",")
}

/** Each selector ends inside the drawing, whatever it says before: `:where` adds no specificity. */
function writeScoped(prelude: Component[], scope: string): { text: string; rules: PaintRule[] } {
  const selectors = splitOnCommas(prelude).map((selector) => writeComplex(selector, scope))
  return {
    text: selectors.map(({ text }) => `${text}:where(.${scope},.${scope} *)`).join(","),
    rules: selectors.map(({ rule }) => rule),
  }
}

/** `(fill: rgb(1 2 3))` asks about a declaration, and is written as one. */
function writeQuery(list: Component[], context: CssContext): string {
  const from = list.findIndex((part) => part.type !== "space")
  const colon = colonAfter(list, from)
  if (colon < 0) return writeCondition(list, context)
  const property = (list[from] as Token).value
  const value = safeValue(list.slice(colon + 1), context, property)
  if (value === null) throw new Rejected()
  return `${escapeIdent(property)}:${list[colon + 1]?.type === "space" ? " " : ""}${value}`
}

function writeCondition(list: Component[], context: CssContext): string {
  const out = new Writer()
  for (const part of list) {
    if (part.type === "space") out.gap()
    else if (part.type === "ident") out.add(escapeIdent(part.value))
    else if (part.type === "number") out.add(part.value)
    else if (part.type === "percentage") out.add(`${part.value}%`)
    else if (part.type === "dimension") out.add(part.value + escapeUnit(part.unit!))
    else if (part.type === "comma") out.add(",")
    else if (part.type === "delim" && "<>=".includes(part.value)) out.add(part.value)
    else if (isGroup(part, "(")) out.add(`(${writeQuery(part.children, context)})`)
    else throw new Rejected()
  }
  return out.toString()
}

const CONDITIONS = new Set(["media", "supports"])
const KEYFRAMES = new Set(["keyframes", "-webkit-keyframes"])

function keyframesName(prelude: Component[]): string | null {
  const solid = prelude.filter((part) => part.type !== "space")
  const [only] = solid
  if (solid.length !== 1 || (only?.type !== "ident" && only?.type !== "string")) return null
  return ["none", "inherit", "initial", "unset"].includes(only.value.toLowerCase()) ? null : only.value
}

function writeStep(prelude: Component[]): string | null {
  const steps = splitOnCommas(prelude).map((step) => {
    const solid = step.filter((part) => part.type !== "space")
    const [only] = solid
    if (solid.length !== 1) return null
    if (only?.type === "percentage") return `${only.value}%`
    const word = only?.type === "ident" ? only.value.toLowerCase() : ""
    return word === "from" || word === "to" ? word : null
  })
  return steps.includes(null) ? null : steps.join(",")
}

class Stylesheet {
  readonly paint: PaintRule[] = []
  private refs: PaintRule["refs"] = []
  private readonly context: CssContext

  constructor(context: CssContext) {
    this.context = {
      ...context,
      ref: (id, property) => {
        this.refs.push({ id, property })
        context.ref(id, property)
      },
    }
  }

  write(list: Component[], depth: number): string {
    return parseRules(list)
      .map((rule) => (rule.kind === "at" ? this.at(rule, depth) : this.rule(rule)))
      .join("")
  }

  private at(rule: AtRule, depth: number): string {
    const name = rule.name.toLowerCase()
    const danger = preludeDanger(rule, false)
    if (danger) {
      this.context.report(danger)
      return ""
    }
    if (rule.block && KEYFRAMES.has(name)) return this.keyframes(name, rule.prelude, rule.block)
    if (rule.block && CONDITIONS.has(name) && depth < MAX_CSS_NESTING) {
      try {
        const condition = writeCondition(rule.prelude, this.context)
        const inside = this.write(rule.block.children, depth + 1)
        return inside ? `@${name}${condition ? ` ${condition}` : ""}{${inside}}` : ""
      } catch (error) {
        if (!(error instanceof Rejected)) throw error
      }
    }
    this.context.report(css(`@${name}`))
    return ""
  }

  private rule(rule: Qualified): string {
    const { prelude, block } = rule
    const danger = preludeDanger(rule, false)
    if (!block || danger) {
      this.context.report(danger ?? css("selector"))
      return ""
    }
    let selector: ReturnType<typeof writeScoped>
    try {
      selector = writeScoped(prelude, this.context.scope)
    } catch (error) {
      if (!(error instanceof BadSelector)) throw error
      this.context.report(css(error.name))
      return ""
    }
    this.refs = []
    const declarations = writeDeclarations(block.children, this.context)
    // One by one: a spread of this many arguments overflows the stack
    if (this.refs.length) for (const painted of selector.rules) this.paint.push({ ...painted, refs: this.refs })
    return declarations ? `${selector.text}{${declarations}}` : ""
  }

  private keyframes(at: string, prelude: Component[], block: Group): string {
    const name = keyframesName(prelude)
    if (name === null) {
      this.context.report(css(`@${at}`))
      return ""
    }
    this.refs = []
    const steps = parseRules(block.children).map((step) => {
      const selector = step.kind === "rule" && step.block ? writeStep(step.prelude) : null
      if (selector === null) return ""
      const declarations = writeDeclarations(step.block!.children, this.context)
      return `${selector}{${declarations}}`
    })
    // Which elements run the animation is not followed: what it paints counts for any of them
    if (this.refs.length) this.paint.push({ ids: [], classes: [], refs: this.refs })
    return `@${at} ${escapeIdent(scopedName(this.context.scope, name))}{${steps.join("")}}`
  }
}

export function filterStylesheet(text: string, context: CssContext): { css: string; paint: PaintRule[] } {
  const stylesheet = new Stylesheet(context)
  return { css: stylesheet.write(components(text), 0), paint: stylesheet.paint }
}

export function filterDeclarations(text: string, context: CssContext): string {
  return writeDeclarations(components(text), context)
}

/** One value, as of a presentation attribute. */
export function filterValue(text: string, context: CssContext, property: string): string | null {
  return safeValue(components(text), context, property)
}

/** The animation names a stylesheet declares. */
export function keyframeNames(text: string): string[] {
  const names: string[] = []
  const walk = (list: Component[], depth: number) => {
    for (const rule of parseRules(list)) {
      if (rule.kind !== "at" || !rule.block) continue
      const at = rule.name.toLowerCase()
      const name = KEYFRAMES.has(at) ? keyframesName(rule.prelude) : null
      if (name !== null) names.push(name)
      else if (CONDITIONS.has(at) && depth < MAX_CSS_NESTING) walk(rule.block.children, depth + 1)
    }
  }
  walk(components(text), 0)
  return names
}

export interface CssDanger {
  start: number
  end: number
  part: RemovedPart
}

function contentDangers(list: Component[], out: CssDanger[]): void {
  for (const item of parseContents(list)) {
    if (item.kind === "at") atDangers(item, out)
    else if (item.kind === "rule") ruleDangers(item, out)
    else {
      const name: Component = { type: "ident", value: item.name, start: item.start, end: item.start }
      const part = findDanger([name, ...item.value], { functions: true, masked: true })
      if (part) out.push({ start: item.start, end: item.end, part })
    }
  }
}

function ruleDangers(rule: Qualified, out: CssDanger[]): void {
  const part = preludeDanger(rule, true)
  if (part) out.push({ start: rule.start, end: rule.end, part })
  else if (rule.block) contentDangers(rule.block.children, out)
}

function atDangers(rule: AtRule, out: CssDanger[]): void {
  const name = rule.name.toLowerCase()
  const kept = CONDITIONS.has(name) || KEYFRAMES.has(name)
  const part = kept ? preludeDanger(rule, true) : css(`@${name}`)
  if (part) out.push({ start: rule.start, end: rule.end, part })
  else if (rule.block) {
    for (const inner of parseRules(rule.block.children)) {
      if (inner.kind === "at") atDangers(inner, out)
      else ruleDangers(inner, out)
    }
  }
}

/** What to cut from CSS before it is stored: whatever would load or run. */
export function cssDangers(text: string, kind: "stylesheet" | "declarations" | "value"): CssDanger[] {
  const list = components(text)
  const out: CssDanger[] = []
  if (kind === "declarations") contentDangers(list, out)
  else if (kind === "value") {
    const part = findDanger(list, { functions: true, masked: true })
    if (part) out.push({ start: 0, end: text.length, part })
  } else {
    for (const rule of parseRules(list)) {
      if (rule.kind === "at") atDangers(rule, out)
      else ruleDangers(rule, out)
    }
  }
  return out
}
