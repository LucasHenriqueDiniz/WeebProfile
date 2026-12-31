/**
 * Reads SVG text into a light tree, keeping where everything was. Names and values come out
 * decoded, so no check is ever made on an encoded string. No recursion, no backtracking.
 */
import { DrawingError } from "./drawing-error"
import { MAX_DEPTH, MAX_ELEMENTS } from "./limits"

/** A run of decoded text and the source it came from: one for one, or one whole reference. */
export interface Piece {
  at: number
  length: number
  from: number
  sourceLength: number
  cdata: boolean
}

export interface XmlText {
  kind: "text"
  value: string
  pieces: Piece[]
}

export interface XmlAttribute {
  name: string
  value: string
  /** Including the space before the name. */
  start: number
  end: number
  pieces: Piece[]
}

export interface XmlElement {
  kind: "element"
  name: string
  start: number
  end: number
  attributes: XmlAttribute[]
  children: (XmlElement | XmlText)[]
}

export interface Span {
  start: number
  end: number
}

export interface XmlDocument {
  root: XmlElement
  /** Processing instructions, the XML declaration among them. */
  instructions: (Span & { target: string })[]
  /** `<!DOCTYPE …>`s with an internal subset. */
  subsets: Span[]
  comments: Span[]
}

export interface ReadOptions {
  /** The text is a template with its `{{ }}` blanked with U+E000, which counts as space inside tags. */
  masked?: boolean
  lineOf(offset: number): number
}

const NAME = /[A-Za-z_:][\w.:-]*/y
const PLAIN_SPACE = /[ \t\r\n\f]*/y
const MASKED_SPACE = /[ \t\r\n\f\ue000]*/y
// eslint-disable-next-line no-control-regex
const SPECIAL = /[&\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu
const REFERENCE = /&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/y

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  copy: "©",
  reg: "®",
  trade: "™",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  bull: "•",
  middot: "·",
  times: "×",
  divide: "÷",
  deg: "°",
  plusmn: "±",
  larr: "←",
  uarr: "↑",
  rarr: "→",
  darr: "↓",
  harr: "↔",
  hearts: "♥",
  laquo: "«",
  raquo: "»",
  iexcl: "¡",
  iquest: "¿",
}

/** XML 1.0's `Char` production. */
function isXmlChar(code: number): boolean {
  if (code === 0x9 || code === 0xa || code === 0xd) return true
  return (code >= 0x20 && code <= 0xd7ff) || (code >= 0xe000 && code <= 0xfffd) || (code >= 0x10000 && code <= 0x10ffff)
}

/** `null` for a name that is not one of the known ones, which then stays as written. */
function dereference(name: string): string | null {
  if (name[0] !== "#") return Object.hasOwn(NAMED, name) ? NAMED[name]! : null
  const code = name[1] === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1))
  return isXmlChar(code) ? String.fromCodePoint(code) : ""
}

/** Appends `source[start, end)` to `into`, with forbidden characters dropped and, unless CDATA, references decoded. */
function decode(into: XmlText, source: string, start: number, end: number, cdata: boolean): void {
  const slice = source.slice(start, end)
  const add = (text: string, from: number, sourceLength: number) => {
    if (!text) return
    into.pieces.push({ at: into.value.length, length: text.length, from, sourceLength, cdata })
    into.value += text
  }
  let done = 0
  SPECIAL.lastIndex = 0
  for (let match = SPECIAL.exec(slice); match; match = SPECIAL.exec(slice)) {
    const at = match.index
    let length = match[0].length
    let replacement = ""
    if (match[0] === "&") {
      REFERENCE.lastIndex = at
      const reference = cdata ? null : REFERENCE.exec(slice)
      const character = reference ? dereference(reference[1]!) : null
      if (character === null) continue
      length = reference![0].length
      replacement = character
    }
    add(slice.slice(done, at), start + done, at - done)
    add(replacement, start + at, length)
    done = at + length
    SPECIAL.lastIndex = done
  }
  add(slice.slice(done), start + done, slice.length - done)
}

const emptyText = (): XmlText => ({ kind: "text", value: "", pieces: [] })

class Reader {
  private at = 0
  private elements = 0
  private readonly document: Omit<XmlDocument, "root"> = { instructions: [], subsets: [], comments: [] }

  constructor(
    private readonly source: string,
    private readonly options: ReadOptions
  ) {}

  read(): XmlDocument {
    this.prolog()
    return { ...this.document, root: this.tree() }
  }

  private fail(code: ConstructorParameters<typeof DrawingError>[0], at: number, detail?: string): DrawingError {
    return new DrawingError(code, { line: this.options.lineOf(at), detail })
  }

  private badTag(start: number): DrawingError {
    return this.fail("bad_tag", start, this.source.slice(start, start + 60))
  }

  private space(): void {
    const space = this.options.masked ? MASKED_SPACE : PLAIN_SPACE
    space.lastIndex = this.at
    space.exec(this.source)
    this.at = space.lastIndex
  }

  private name(): string | null {
    NAME.lastIndex = this.at
    const match = NAME.exec(this.source)
    if (!match) return null
    this.at = NAME.lastIndex
    return match[0]
  }

  private startsWith(text: string): boolean {
    return this.source.startsWith(text, this.at)
  }

  /** Moves past the next `end`, searching from `skip` characters on. */
  private past(end: string, skip: number, code: "not_svg" | "bad_tag"): number {
    const start = this.at
    const close = this.source.indexOf(end, start + skip)
    if (close < 0) throw code === "not_svg" ? this.fail(code, start) : this.badTag(start)
    this.at = close + end.length
    return close
  }

  private comment(code: "not_svg" | "bad_tag"): void {
    const start = this.at
    this.past("-->", 4, code)
    this.document.comments.push({ start, end: this.at })
  }

  private instruction(code: "not_svg" | "bad_tag"): void {
    const start = this.at
    this.at += 2
    const target = this.name() ?? ""
    this.at = start
    this.past("?>", 2, code)
    this.document.instructions.push({ start, end: this.at, target })
  }

  private prolog(): void {
    if (this.startsWith("\ufeff")) this.at++
    for (;;) {
      this.space()
      if (this.startsWith("<?")) this.instruction("not_svg")
      else if (this.startsWith("<!--")) this.comment("not_svg")
      else if (this.source.slice(this.at, this.at + 9).toUpperCase() === "<!DOCTYPE") this.doctype()
      else break
    }
  }

  /** Skipped whole. Quotes and comments are followed, so that a `]` or `>` inside them ends nothing. */
  private doctype(): void {
    const start = this.at
    let subset = false
    let inside = false
    for (let i = start + 9; i < this.source.length; i++) {
      const c = this.source[i]!
      if (c === '"' || c === "'") {
        const close = this.source.indexOf(c, i + 1)
        if (close < 0) break
        i = close
      } else if (inside && this.source.startsWith("<!--", i)) {
        const close = this.source.indexOf("-->", i + 4)
        if (close < 0) break
        i = close + 2
      } else if (c === "[") subset = inside = true
      else if (c === "]") inside = false
      else if (c === ">" && !inside) {
        this.at = i + 1
        if (subset) this.document.subsets.push({ start, end: this.at })
        return
      }
    }
    throw this.fail("not_svg", start)
  }

  private tree(): XmlElement {
    const start = this.at
    if (!this.startsWith("<")) throw this.fail("not_svg", start)
    this.at++
    if (this.name() !== "svg") throw this.fail("not_svg", start)
    this.at = start
    const stack: XmlElement[] = []
    const { element: root, open } = this.startTag()
    if (open) stack.push(root)
    while (stack.length) this.content(stack)
    return root
  }

  private content(stack: XmlElement[]): void {
    const parent = stack.at(-1)!
    const next = this.source.indexOf("<", this.at)
    if (next < 0) throw this.fail("unclosed_tag", parent.start, `<${parent.name}>`)
    this.text(parent, this.at, next, false)
    this.at = next
    if (this.startsWith("<!--")) this.comment("bad_tag")
    else if (this.startsWith("<![CDATA[")) {
      const from = this.at + 9
      this.text(parent, from, this.past("]]>", 9, "bad_tag"), true)
    } else if (this.startsWith("<!")) throw this.badTag(this.at)
    else if (this.startsWith("<?")) this.instruction("bad_tag")
    else if (this.startsWith("</")) this.endTag(stack)
    else {
      const { element, open } = this.startTag()
      parent.children.push(element)
      if (!open) return
      if (stack.length >= MAX_DEPTH) throw this.fail("too_deep", element.start, `<${element.name}>`)
      stack.push(element)
    }
  }

  /** Runs of text split by comments or CDATA become one node. */
  private text(parent: XmlElement, start: number, end: number, cdata: boolean): void {
    if (end <= start) return
    const last = parent.children.at(-1)
    const node = last?.kind === "text" ? last : emptyText()
    decode(node, this.source, start, end, cdata)
    if (node !== last && node.value) parent.children.push(node)
  }

  private endTag(stack: XmlElement[]): void {
    const start = this.at
    this.at += 2
    const name = this.name()
    this.space()
    if (name === null || this.source[this.at] !== ">") throw this.badTag(start)
    this.at++
    const top = stack.at(-1)!
    if (top.name === name) {
      stack.pop()
      top.end = this.at
    } else if (stack.some((element) => element.name === name)) {
      throw this.fail("unclosed_tag", top.start, `<${top.name}>`)
    } else throw this.fail("unopened_tag", start, `</${name}>`)
  }

  private startTag(): { element: XmlElement; open: boolean } {
    const start = this.at
    this.at++
    const name = this.name()
    if (name === null) throw this.badTag(start)
    if (++this.elements > MAX_ELEMENTS) throw this.fail("too_many_shapes", start)
    const element: XmlElement = { kind: "element", name, start, end: start, attributes: [], children: [] }
    for (;;) {
      const before = this.at
      this.space()
      if (this.startsWith(">")) {
        this.at++
        return { element, open: true }
      }
      if (this.startsWith("/>")) {
        this.at += 2
        element.end = this.at
        return { element, open: false }
      }
      // Repeated names are all kept: the filter takes the first, `checkDrawing` looks at each
      element.attributes.push(this.attribute(before, start))
    }
  }

  private attribute(before: number, tag: number): XmlAttribute {
    const name = this.name()
    this.space()
    if (name === null || this.source[this.at] !== "=") throw this.badTag(tag)
    this.at++
    this.space()
    const quote = this.source[this.at]
    if (quote !== '"' && quote !== "'") throw this.badTag(tag)
    const from = this.at + 1
    const close = this.source.indexOf(quote, from)
    if (close < 0 || this.source.slice(from, close).includes("<")) throw this.badTag(tag)
    this.at = close + 1
    const text = emptyText()
    decode(text, this.source, from, close, false)
    return { name, value: text.value, start: before, end: this.at, pieces: text.pieces }
  }
}

export function readSvg(source: string, options: ReadOptions): XmlDocument {
  return new Reader(source, options).read()
}
