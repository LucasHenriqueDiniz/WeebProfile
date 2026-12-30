/** A CSS tokenizer, the part of CSS Syntax 3 the filter needs. Escapes are decoded here, so nothing hides in one. */

export type TokenType =
  | "ident"
  | "function"
  | "at"
  | "hash"
  | "string"
  | "url"
  | "bad"
  | "number"
  | "percentage"
  | "dimension"
  | "delim"
  | "space"
  | "cdo"
  | "colon"
  | "semicolon"
  | "comma"
  | "open"
  | "close"

export interface Token {
  type: TokenType
  /** Decoded. For numbers, percentages and dimensions, the number as written. For a comment, a `space` of nothing. */
  value: string
  start: number
  end: number
  unit?: string
  /** A hash that works as an id selector. */
  isId?: boolean
}

const isNewline = (c: string) => c === "\n" || c === "\r" || c === "\f"
const isSpace = (c: string) => c === " " || c === "\t" || isNewline(c)
const isDigit = (c: string) => c >= "0" && c <= "9"
const isHex = (c: string) => /^[\da-fA-F]$/.test(c)
const isNameStart = (c: string) =>
  (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || c === "_" || c >= "\u0080" || c === "\0"
const isName = (c: string) => isNameStart(c) || isDigit(c) || c === "-"
const isNonPrintable = (c: string) =>
  (c >= "\0" && c <= "\b") || c === "\v" || (c >= "\u000e" && c <= "\u001f") || c === "\u007f"

class Tokenizer {
  private at = 0
  constructor(private readonly css: string) {}

  run(): Token[] {
    const tokens: Token[] = []
    while (this.at < this.css.length) {
      const start = this.at
      const token = this.next()
      tokens.push({ ...token, start, end: this.at })
    }
    return tokens
  }

  private char(offset = 0): string {
    return this.css[this.at + offset] ?? ""
  }

  private isEscape(offset = 0): boolean {
    return this.char(offset) === "\\" && !isNewline(this.char(offset + 1))
  }

  private startsIdent(): boolean {
    const c = this.char()
    if (c === "-") return isNameStart(this.char(1)) || this.char(1) === "-" || this.isEscape(1)
    return isNameStart(c) || this.isEscape()
  }

  private startsNumber(): boolean {
    const c = this.char()
    const signed = c === "+" || c === "-"
    const offset = signed ? 1 : 0
    const first = this.char(offset)
    return isDigit(first) || (first === "." && isDigit(this.char(offset + 1)))
  }

  private next(): Omit<Token, "start" | "end"> {
    const c = this.char()
    if (c === "/" && this.char(1) === "*") {
      const close = this.css.indexOf("*/", this.at + 2)
      this.at = close < 0 ? this.css.length : close + 2
      return { type: "space", value: "" }
    }
    if (isSpace(c)) {
      while (isSpace(this.char())) this.at++
      return { type: "space", value: " " }
    }
    if (c === '"' || c === "'") return this.string(c)
    if (this.startsNumber()) return this.numeric()
    if (this.css.startsWith("<!--", this.at)) return this.take("cdo", 4)
    if (this.css.startsWith("-->", this.at)) return this.take("cdo", 3)
    if (this.startsIdent()) return this.identLike()
    if (c === "#" && (isName(this.char(1)) || this.isEscape(1))) {
      this.at++
      const isId = this.startsIdent()
      return { type: "hash", value: this.name(), isId }
    }
    if (c === "@") {
      this.at++
      if (this.startsIdent()) return { type: "at", value: this.name() }
      return { type: "delim", value: c }
    }
    if (c === ":") return this.take("colon", 1)
    if (c === ";") return this.take("semicolon", 1)
    if (c === ",") return this.take("comma", 1)
    if (c === "(" || c === "[" || c === "{") return this.take("open", 1)
    if (c === ")" || c === "]" || c === "}") return this.take("close", 1)
    return this.take("delim", 1)
  }

  private take(type: TokenType, length: number): Omit<Token, "start" | "end"> {
    const value = this.css.slice(this.at, this.at + length)
    this.at += length
    return { type, value }
  }

  private escape(): string {
    this.at++
    if (this.at >= this.css.length) return "\ufffd"
    if (!isHex(this.char())) {
      const character = String.fromCodePoint(this.css.codePointAt(this.at)!)
      this.at += character.length
      return character
    }
    let hex = ""
    while (hex.length < 6 && isHex(this.char())) hex += this.css[this.at++]
    if (this.char() === "\r" && this.char(1) === "\n") this.at += 2
    else if (isSpace(this.char())) this.at++
    const code = parseInt(hex, 16)
    const invalid = code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)
    return invalid ? "\ufffd" : String.fromCodePoint(code)
  }

  private name(): string {
    let name = ""
    for (;;) {
      if (isName(this.char())) name += this.css[this.at++]
      else if (this.isEscape()) name += this.escape()
      else return name
    }
  }

  private numeric(): Omit<Token, "start" | "end"> {
    const start = this.at
    const digits = () => {
      while (isDigit(this.char())) this.at++
    }
    if (this.char() === "+" || this.char() === "-") this.at++
    digits()
    if (this.char() === "." && isDigit(this.char(1))) {
      this.at++
      digits()
    }
    const signed = this.char(1) === "+" || this.char(1) === "-"
    if ((this.char() === "e" || this.char() === "E") && isDigit(this.char(signed ? 2 : 1))) {
      this.at += signed ? 2 : 1
      digits()
    }
    const value = this.css.slice(start, this.at)
    if (this.startsIdent()) return { type: "dimension", value, unit: this.name() }
    if (this.char() !== "%") return { type: "number", value }
    this.at++
    return { type: "percentage", value }
  }

  private identLike(): Omit<Token, "start" | "end"> {
    const name = this.name()
    if (this.char() !== "(") return { type: "ident", value: name }
    this.at++
    // U+E000 stands for a `{{ }}` in a template being checked, which may turn out to be nothing
    if (name.replaceAll("\ue000", "").toLowerCase() !== "url") return { type: "function", value: name }
    let offset = 0
    while (isSpace(this.char(offset))) offset++
    const quoted = this.char(offset) === '"' || this.char(offset) === "'"
    return quoted ? { type: "function", value: name } : this.url()
  }

  private url(): Omit<Token, "start" | "end"> {
    let value = ""
    const skipSpaces = () => {
      while (isSpace(this.char())) this.at++
    }
    skipSpaces()
    while (this.at < this.css.length) {
      const c = this.char()
      if (c === ")") {
        this.at++
        break
      }
      if (isSpace(c)) {
        skipSpaces()
        if (this.char() && this.char() !== ")") return this.badUrl()
      } else if (c === '"' || c === "'" || c === "(" || isNonPrintable(c)) return this.badUrl()
      else if (c === "\\") {
        if (!this.isEscape()) return this.badUrl()
        value += this.escape()
      } else {
        value += c
        this.at++
      }
    }
    return { type: "url", value }
  }

  private badUrl(): Omit<Token, "start" | "end"> {
    while (this.at < this.css.length) {
      if (this.char() === ")") {
        this.at++
        break
      }
      if (this.isEscape()) this.escape()
      else this.at++
    }
    return { type: "bad", value: "url" }
  }

  private string(quote: string): Omit<Token, "start" | "end"> {
    let value = ""
    this.at++
    while (this.at < this.css.length) {
      const c = this.char()
      if (c === quote) {
        this.at++
        break
      }
      if (isNewline(c)) return { type: "bad", value: "string" }
      if (c !== "\\") {
        value += c
        this.at++
      } else if (isNewline(this.char(1))) this.at += this.char(1) === "\r" && this.char(2) === "\n" ? 3 : 2
      else if (this.char(1)) value += this.escape()
      else this.at++
    }
    return { type: "string", value }
  }
}

export function tokenizeCss(css: string): Token[] {
  return new Tokenizer(css).run()
}
