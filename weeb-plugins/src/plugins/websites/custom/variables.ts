/** What the drawing of a site can write. */
import { type DrawingValues, ink, type ListFields } from "../../shared/custom"
import type { WebsiteEntry } from "../types"

/** For a site whose page says no color: one of these, always the same for a domain. */
const PALETTE = ["#e5484d", "#d6409f", "#8e4ec6", "#5b5bd6", "#0070f3", "#0d9488", "#2f9e57", "#e8590c"]

function paletteColor(domain: string): string {
  let hash = 0
  for (const letter of domain) hash = (hash * 31 + letter.codePointAt(0)!) >>> 0
  return PALETTE[hash % PALETTE.length]!
}

/** A picture a drawing shows: a raster data URI, which the SVG ones of the sample data are not. */
const picture = (value: string | null | undefined): string | undefined =>
  value && /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(value) ? value : undefined

/** At most `length` letters, the last an ellipsis when the text goes on. */
function cut(text: string, length: number, goesOn: boolean): string {
  const letters = [...text]
  if (letters.length + (goesOn ? 1 : 0) <= length) return goesOn ? `${text}…` : text
  return `${letters
    .slice(0, length - 1)
    .join("")
    .trimEnd()}…`
}

/** SVG text does not wrap by itself: the text broken at spaces into at most `most` lines. */
export function textLines(text: string, length: number, most: number): Array<{ text: string }> {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word
    if ([...longer].length <= length) {
      line = longer
      continue
    }
    if (line) lines.push(line)
    line = [...word].length > length ? cut(word, length, false) : word
  }
  if (line) lines.push(line)
  if (lines.length <= most) return lines.map((each) => ({ text: each }))
  const kept = lines.slice(0, most)
  const last = kept[most - 1]!
  kept[most - 1] = last.endsWith("…") ? last : cut(last, length, true)
  return kept.map((each) => ({ text: each }))
}

export function websiteValues(site: WebsiteEntry): DrawingValues {
  const icon = picture(site.icon ?? site.favicon)
  const color = site.color || paletteColor(site.domain)
  const titleLines = textLines(site.title, 16, 2)
  const descriptionLines = textLines(site.description ?? "", 24, 3)
  return {
    title: site.title,
    description: site.description ?? undefined,
    domain: site.domain,
    url: site.url,
    icon,
    image: picture(site.thumbnail),
    color,
    ink: ink(color),
    // What a drawing writes in the icon's place
    letter: icon ? undefined : [...site.title.trim()][0]?.toUpperCase(),
    title_lines: titleLines,
    title_rows: titleLines.length,
    description_lines: descriptionLines,
    description_rows: descriptionLines.length,
  }
}

export const websiteItems: ListFields = {
  title_lines: ["text"],
  description_lines: ["text"],
}
