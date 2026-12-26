/**
 * Text as shapes. A README image cannot load a font and the generator has no browser to
 * measure a line with, so the scene measures and draws its letters from glyphs.ts.
 */

import { BODY_FONT, TITLE_FONT } from "./glyphs"

const FONTS = { title: TITLE_FONT, body: BODY_FONT }
export type SceneFont = keyof typeof FONTS

/** A character the fonts lack (an emoji, Japanese) is drawn by the reader's own font in this much room. */
const FALLBACK_ADVANCE = 1000

export type Glyph = { x: number; d: string } | { x: number; char: string }

/** Where each letter goes, in thousandths of the font size. */
export function layOut(font: SceneFont, text: string): { glyphs: Glyph[]; width: number } {
  const { shapes, kerning } = FONTS[font]
  const glyphs: Glyph[] = []
  let x = 0
  let previous = ""
  for (const char of text.normalize("NFC")) {
    // A joiner or a variation selector belongs to the emoji before it and has no width.
    if (/[\p{Mn}\p{Cf}]/u.test(char)) continue
    x += kerning[previous + char] ?? 0
    const shape = Object.hasOwn(shapes, char) ? shapes[char]! : null
    if (shape) {
      if (shape[1]) glyphs.push({ x, d: shape[1] })
    } else if (char.trim()) {
      glyphs.push({ x, char })
    }
    x += shape ? shape[0] : FALLBACK_ADVANCE
    previous = char
  }
  return { glyphs, width: x }
}

export function textWidth(font: SceneFont, size: number, text: string): number {
  return (layOut(font, text).width * size) / 1000
}

/** The text cut to `max` pixels, with an ellipsis when it was cut. */
export function truncate(font: SceneFont, size: number, text: string, max: number): string {
  if (textWidth(font, size, text) <= max) return text
  const chars = [...text]
  while (chars.length > 0 && textWidth(font, size, `${chars.join("").trimEnd()}…`) > max) chars.pop()
  return `${chars.join("").trimEnd()}…`
}

/** The biggest size, from `size` down to `min`, at which the text fits; cut if it fits at none. */
export function fit(
  font: SceneFont,
  size: number,
  min: number,
  text: string,
  max: number
): { size: number; text: string } {
  const natural = textWidth(font, size, text)
  const fitted = natural <= max ? size : Math.max(min, Math.floor((size * max * 10) / natural) / 10)
  return { size: fitted, text: truncate(font, fitted, text, max) }
}

/** One sentence to a line when they all fit that way, wrapped between words otherwise. */
export function paragraph(font: SceneFont, size: number, text: string, max: number, lines: number): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean)
  const fits = sentences.length <= lines && sentences.every((sentence) => textWidth(font, size, sentence) <= max)
  return fits ? sentences : wrap(font, size, text, max, lines)
}

/** The text in at most `lines` lines of `max` pixels, broken between words. */
export function wrap(font: SceneFont, size: number, text: string, max: number, lines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const result: string[] = []
  while (words.length > 0 && result.length < lines) {
    if (result.length === lines - 1) {
      result.push(truncate(font, size, words.splice(0).join(" "), max))
      break
    }
    let line = words.shift()!
    while (words.length > 0 && textWidth(font, size, `${line} ${words[0]}`) <= max) line += ` ${words.shift()}`
    result.push(truncate(font, size, line, max))
  }
  return result
}
