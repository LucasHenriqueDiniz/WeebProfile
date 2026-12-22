import type { ReactElement } from "react"
import { renderToString } from "react-dom/server"

/**
 * What XML 1.0 leaves out of its `Char` production: the control characters but tab, line
 * feed and carriage return, a surrogate without its pair, U+FFFE and U+FFFF. With the `u`
 * flag a pair is read as one character, so an emoji does not match.
 */
// eslint-disable-next-line no-control-regex
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu

/** `&#2;` and `&#x2;`: a reference to a character the document cannot carry is as fatal. */
const CHARACTER_REFERENCE = /&#(?:x([0-9a-f]+)|([0-9]+));/gi

function isXmlChar(codePoint: number): boolean {
  return (
    codePoint === 0x9 ||
    codePoint === 0xa ||
    codePoint === 0xd ||
    (codePoint >= 0x20 && codePoint <= 0xd7ff) ||
    (codePoint >= 0xe000 && codePoint <= 0xfffd) ||
    (codePoint >= 0x10000 && codePoint <= 0x10ffff)
  )
}

/** The same markup without the characters, and the references to them, that XML refuses. */
export function stripInvalidXmlChars(markup: string): string {
  return markup
    .replace(INVALID_XML_CHARS, "")
    .replace(CHARACTER_REFERENCE, (reference, hex?: string, decimal?: string) =>
      isXmlChar(hex ? parseInt(hex, 16) : Number(decimal)) ? reference : ""
    )
}

/**
 * The SVG as it is published. Every SVG the generator answers, card or tile, is written
 * here.
 *
 * The file is served as image/svg+xml and goes through the XML parser, which stops at the
 * first character XML does not allow: one U+0002 in a title pasted from a PDF, or in the
 * name of a site, and no browser drew the card, while the dashboard published it as good.
 * React escapes markup but passes those characters on.
 */
export function renderSvgMarkup(svg: ReactElement): string {
  return stripInvalidXmlChars(renderToString(svg))
}
