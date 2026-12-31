/**
 * What "Copy the request" copies: the rules of a drawing, the person's variables with today's
 * values and their idea, for whatever AI they already use. In English, which every model follows
 * best; only the labels it writes are in the editor's language.
 *
 * The examples use the person's own variables. With invented names, a model copied the name of the
 * example into the drawing.
 */
import type { DrawingItem, DrawingValue, DrawingValues, ListFields } from "@weeb/weeb-plugins/custom"
import { isPicture } from "./variables"

export interface AiRequest {
  /** As the person reads it: "MyAnimeList". */
  plugin: string
  values: DrawingValues
  /** The fields of each list, for the ones that are empty today. */
  items: ListFields
  idea: string
  width: number
  /** The language of the labels, in English: "Spanish". */
  language: string
}

function today(value: DrawingValue | DrawingItem[]): string {
  if (typeof value === "number") return String(value)
  if (isPicture(value)) return "(image)"
  return JSON.stringify(String(value).slice(0, 40))
}

const isEmpty = (value: unknown): boolean => value === undefined || value === null || value === ""

export function aiRequest({ plugin, values, items, idea, width, language }: AiRequest): string {
  const lists = Object.entries(items).map(([name, fields]) => {
    const value = values[name]
    const list = Array.isArray(value) ? value : []
    return { name, fields, length: list.length, first: list[0] ?? {} }
  })
  const single = Object.entries(values).filter(([name]) => !Object.hasOwn(items, name))

  // The names of the examples
  const list = lists.find(({ length }) => length > 2) ?? lists.find(({ length }) => length > 0) ?? lists[0]!
  const text = list.fields.find((field) => typeof list.first[field] === "string") ?? list.fields[0]!
  const amount = list.fields.find((field) => typeof list.first[field] === "number") ?? "n"
  // Before the sample arrives there is no variable to name
  const number = (single.find(([, value]) => typeof value === "number") ?? single[0])?.[0] ?? amount
  const picture =
    lists.flatMap(({ fields, first }) => fields.filter((field) => isPicture(first[field])))[0] ??
    single.find(([, value]) => isPicture(value))?.[0]

  const rules = [
    `Reply with one SVG code block and nothing else. Start with <svg viewBox="0 0 ${width} H">, where H is any height from 120 to 320. No width or height on <svg>.`,
    "Only SVG elements and one <style>. No script, no foreignObject, no HTML, no links, no external files or fonts. Quote every attribute.",
    "Text does not wrap in SVG: keep it short and inside the card. Smallest font-size: 13. Use font-family: Poppins, sans-serif (400 to 700).",
    "Draw the card's own background: a rounded <rect> (rx 24) that fills the viewBox. It has to look good on a white page and on a black page.",
    "Make it colorful, full and rounded, with bold shapes and no thin lines. Add gentle CSS animations (transform and opacity only) that also look right when stopped.",
    'To move something that is also animated, wrap it: put the position in transform="translate(...)" on an outer <g> and the animation on an inner <g>.',
  ]
  const writing = [
    `{{${number}}} writes the value. In text a number gets a thousands separator, in an attribute it stays plain. {{${number}|word|words}} writes "word" for exactly 1 and "words" for any other number.`,
    `{{${list.name}.1.${text}}} is one field of the first item of a list. {{${text}|16}} cuts a long text at 16 letters.`,
    `font-size="{{fit(20, 240, ${text})}}" is 20, or smaller when the text would be wider than 240. Use it for a variable or a setting that can be long.`,
    `{{#${list.name} 5}} <g>...</g> {{/${list.name}}} repeats what is inside for the first 5 items of ${list.name}. Inside it, write the fields of the item directly, as {{${text}}}, plus {{i}} (0, 1, 2...), {{n}} (1, 2, 3...) and {{total}}.`,
    '{{#repeat 12}} <g>...</g> {{/repeat}} repeats 12 times without a list. "repeat" is the only special word: every other name after # is one of my lists.',
    `Math works inside the braces: {{i * 70 + 20}}, {{${amount} / 2}}, with + - * / % ( ) sqrt() min() max() round(). There is no if.`,
    ...(picture ? [`Images: <image href="{{${picture}}}" .../> with a clipPath for rounded corners.`] : []),
    `Let me adjust it without code: write 3 to 6 settings as {{$name "Label" = value}} where they are first used, then {{$name}} anywhere else. A value like #ff6542 becomes a color picker, 5 a number, some text (no quotes) a text field, and @${number} a choice of which variable to show. Write the labels in ${language}.`,
  ]
  const variables = [
    ...single.map(([name, value]) => `${name} = ${isEmpty(value) ? "(empty today)" : today(value)}`),
    ...lists.map(({ name, fields, length, first }) =>
      length > 0
        ? `${name} (list of ${length}): ${fields.map((field) => (isEmpty(first[field]) ? field : `${field} = ${today(first[field])}`)).join(", ")}`
        : `${name} (list, empty today): ${fields.join(", ")}`
    ),
  ]
  const section = (title: string, lines: string[]) => `${title}\n${lines.map((line) => `- ${line}`).join("\n")}`

  return [
    `Draw one card for my GitHub profile README as a single SVG. My idea: ${idea}`,
    `It is a template: WeebProfile fills it with my live ${plugin} data every day.`,
    section("RULES", rules),
    section("VARIABLES (write them inside double braces)", writing),
    section(`MY ${plugin.toUpperCase()} VARIABLES, with today's values`, variables),
  ].join("\n\n")
}

/** For a narrower version of the person's drawing, for a phone. */
export function phoneRequest(text: string): string {
  const rules = [
    "Reply with one SVG code block and nothing else.",
    'Start with <svg viewBox="0 0 308 H">, with H as tall as it needs, up to 400. No width or height on <svg>.',
    "Same scene, same colors, same texts. What is side by side can go one above the other, and small details can go.",
    "If the background stops some units before the bottom, keep that empty strip: it is the space to the next image.",
    "Smallest font-size: 13. Nothing passes over a text.",
    'What is inside double braces is filled in later, like {{title}}, {{$color "Color" = @color}} or {{#title_lines 2}}. Keep every one, with its names, labels and counts. Only the positions and sizes written in a sum, like {{i * 30 + 64}}, are yours to change.',
    ...(/\bdata:/.test(text) ? ["Keep every address that starts with data: exactly as it is."] : []),
    "Only SVG elements and one <style>. No script, no foreignObject, no HTML, no external files or fonts.",
  ]
  return `Redraw this SVG of mine, narrower, for phones. It is a drawing for my GitHub profile README.

RULES
${rules.map((rule) => `- ${rule}`).join("\n")}

MY DRAWING
${text}`
}

/**
 * The text with each embedded picture by a short name, which would make a request huge, and the
 * way to put them back in the answer.
 */
export function withoutPictures(text: string): { text: string; restore: (answer: string) => string } {
  const pictures: string[] = []
  const short = text.replace(/data:image\/[\w.+-]+;base64,[A-Za-z0-9+/]+={0,2}/g, (picture) => {
    const known = pictures.indexOf(picture)
    return `data:picture-${known < 0 ? pictures.push(picture) : known + 1}`
  })
  return {
    text: short,
    restore: (answer) => answer.replace(/data:picture-(\d+)/g, (name, at) => pictures[Number(at) - 1] ?? name),
  }
}

/** For the same conversation with the AI, when what it answered cannot be drawn. */
export function repairRequest(message: string, line?: number): string {
  const where = line === undefined ? "" : ` on line ${line}`
  return `WeebProfile could not draw your SVG. There is a mistake${where}: ${message}\n\nFix it, check the rest for the same mistake, and send the whole SVG again in one code block, with the same variables and settings.`
}
