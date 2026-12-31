/**
 * Where in the markup a template is while it is being filled: a value is formatted and
 * cleaned differently in text, in a tag, in CSS and in CDATA. It is fed the static text
 * only, since a value is escaped and cannot open or close anything.
 */

type Mode = "text" | "open" | "name" | "tag" | "quoted" | "comment" | "cdata" | "declaration"

const COMMENT = "!--"
const CDATA = "![CDATA["

export class MarkupContext {
  private mode: Mode = "text"
  private buffer = ""
  private attribute = ""
  private afterSpace = true
  private quote = ""
  private closing = false
  private selfClosing = false
  private inStyle = false

  get where(): "text" | "markup" | "css" {
    if (this.mode === "quoted") return this.attribute === "style" ? "css" : "markup"
    if (this.mode === "text" || this.mode === "cdata") return this.inStyle ? "css" : "text"
    return "markup"
  }

  get inCdata(): boolean {
    return this.mode === "cdata"
  }

  feed(chunk: string): void {
    for (let i = 0; i < chunk.length; i++) this.step(chunk[i]!)
  }

  private step(c: string): void {
    switch (this.mode) {
      case "text":
        if (c === "<") this.start("open")
        return
      case "open":
        return this.opening(c)
      case "name":
        if (c === ">") this.finishTag()
        else if (c === "/" && !this.closing) this.intoTag(c)
        else if (/\s/.test(c)) this.intoTag(c)
        else if (this.buffer.length < 40) this.buffer += c
        return
      case "tag":
        return this.intoTag(c)
      case "quoted":
        if (c === this.quote) this.mode = "tag"
        return
      case "comment":
        return this.until(c, "-->")
      case "cdata":
        return this.until(c, "]]>")
      case "declaration":
        if (c === ">") this.mode = "text"
    }
  }

  private start(mode: Mode): void {
    this.mode = mode
    this.buffer = ""
    this.attribute = ""
    this.afterSpace = true
    this.closing = false
    this.selfClosing = false
  }

  private opening(c: string): void {
    const seen = this.buffer + c
    if (seen === COMMENT) this.start("comment")
    else if (seen === CDATA) this.start("cdata")
    else if (COMMENT.startsWith(seen) || CDATA.startsWith(seen)) this.buffer = seen
    else if (seen[0] === "!" || seen[0] === "?") this.mode = c === ">" ? "text" : "declaration"
    else if (seen === "/") {
      this.closing = true
      this.mode = "name"
      this.buffer = ""
    } else {
      this.mode = "name"
      this.buffer = seen
    }
  }

  private intoTag(c: string): void {
    this.mode = "tag"
    if (c === ">") return this.finishTag()
    this.selfClosing = c === "/"
    if (c === '"' || c === "'") {
      this.quote = c
      this.mode = "quoted"
    } else if (/\s/.test(c)) {
      this.afterSpace = true
    } else if (c !== "=" && c !== "/") {
      this.attribute = this.afterSpace ? c : (this.attribute + c).slice(0, 40)
      this.afterSpace = false
    }
  }

  private finishTag(): void {
    if (this.buffer === "style") this.inStyle = !this.closing && !this.selfClosing
    this.mode = "text"
  }

  private until(c: string, end: string): void {
    this.buffer = (this.buffer + c).slice(-end.length)
    if (this.buffer === end) this.mode = "text"
  }
}
