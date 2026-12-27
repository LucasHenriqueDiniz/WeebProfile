/**
 * Text as shapes. A README image cannot load a font and the generator has no browser to
 * measure a line with, so the scene measures and draws its letters from glyphs.ts.
 */

import { BODY_FONT, TITLE_FONT } from "./glyphs"

const FONTS = { title: TITLE_FONT, body: BODY_FONT }
export type SceneFont = keyof typeof FONTS

/** A letter by its shape, or a run of characters the fonts lack, drawn by the reader's own font. */
export type Glyph = { x: number; d: string } | { x: number; text: string; width: number }

/** An emoji or an East Asian character is as wide as it is tall. */
const WIDE =
  /[\p{Extended_Pictographic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef]/u
/** Accents, vowel signs and joiners sit on the character before them. */
const NO_WIDTH = /[\p{Mn}\p{Me}\p{Cf}]/u

/** Room for a character of a font nobody here can measure: the run is then stretched to fit it. */
const guessedAdvance = (char: string): number => (NO_WIDTH.test(char) ? 0 : WIDE.test(char) ? 1000 : 620)

/**
 * Where each letter goes, in thousandths of the font size. Characters the fonts lack stay
 * together in one run, so that Arabic joins, Hindi keeps its vowels and a family emoji is one.
 */
export function layOut(font: SceneFont, text: string): { glyphs: Glyph[]; width: number } {
  const { shapes, kerning } = FONTS[font]
  const glyphs: Glyph[] = []
  let x = 0
  let previous = ""
  let run: { x: number; text: string; width: number } | null = null
  for (const char of text.normalize("NFC")) {
    const shape = Object.hasOwn(shapes, char) ? shapes[char]! : null
    if (!shape) {
      if (!run) {
        // A stray accent after a letter that has its shape: there is nothing to put it on.
        if (NO_WIDTH.test(char)) continue
        run = { x, text: "", width: 0 }
        glyphs.push(run)
      }
      run.text += char
      run.width += guessedAdvance(char)
      x += guessedAdvance(char)
    } else {
      run = null
      x += kerning[previous + char] ?? 0
      if (shape[1]) glyphs.push({ x, d: shape[1] })
      x += shape[0]
    }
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

/** The biggest size, from `size` down to `min`, at which the text fits whole in `lines` lines. */
export function fitLines(
  font: SceneFont,
  size: number,
  min: number,
  text: string,
  max: number,
  lines: number
): { size: number; lines: string[] } {
  const whole = text.split(/\s+/).filter(Boolean).join(" ")
  for (let fitted = size; fitted > min; fitted--) {
    const wrapped = wrap(font, fitted, text, max, lines)
    if (wrapped.join(" ") === whole) return { size: fitted, lines: wrapped }
  }
  return { size: min, lines: wrap(font, min, text, max, lines) }
}
