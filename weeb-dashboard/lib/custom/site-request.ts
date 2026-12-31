/**
 * What "Copy the request" copies for one site of the plugin Websites: the rules of a banner or
 * of a pill, what the site says today and the person's idea, for whatever AI they already use.
 * In English, which every model follows best; only the labels it writes are in the editor's
 * language.
 */
import type { DrawingValue, DrawingValues } from "@weeb/weeb-plugins/custom"
import { isPicture } from "./variables"

export interface SiteRequest {
  kind: "banner" | "pill"
  values: DrawingValues
  idea: string
  /** The language of the labels, in English: "Spanish". */
  language: string
}

function today(name: string, value: DrawingValue): string {
  if (value === undefined || value === null || value === "") return "(empty)"
  if (name !== "url" && isPicture(value)) return "(image)"
  return typeof value === "number" ? String(value) : JSON.stringify(String(value).slice(0, 80))
}

/** What a drawing of a site can write. The counts of lines are explained with the lines. */
const SINGLE = ["title", "description", "domain", "url", "color", "ink", "icon", "image"] as const

const SIZES = {
  banner: [
    'Start with <svg viewBox="0 0 415 190">, or another width up to 830 if my idea asks for it. No width or height on <svg>.',
    "Draw the banner's own background: a rounded <rect> (rx 24), as wide as the viewBox and 8 shorter than it. Those last 8 stay empty: they are the space to the next image.",
    "Two texts only: the title, big, and the description. Nothing ever passes over them. Smallest font-size: 13.",
    "Make it a cute scene about what the site does: colorful, full and rounded, with bold shapes, no thin lines and no empty areas. The main figure takes at most 60% of the height.",
    "Add gentle CSS animations (transform and opacity only): slow, small, one thing happening at a time. It also has to look right when stopped.",
  ],
  pill: [
    'Start with <svg viewBox="0 0 {{round(width(title, 14) + 60)}} 46">: the width of the title at font-size 14, plus 60 for the icon and the padding (change the 60 if you need more). Use the same sum for the width of the <rect>. No width or height on <svg>.',
    "Draw the button's own background: a <rect> with rx 20, as wide as the viewBox and 40 high, at the top. The last 6 stay empty: they are the space to the next row.",
    "One text only: the title, font-size 14, font-weight 600. One small icon at its left, 16 to 20 wide.",
    "Make it colorful and rounded, with no thin lines and no clutter.",
    "Add one small CSS animation (transform and opacity only): 2 or 3 pixels, once every 5 or 6 seconds. It also has to look right when stopped.",
  ],
}

export function siteRequest({ kind, values, idea, language }: SiteRequest): string {
  const rules = [
    "Reply with one SVG code block and nothing else.",
    ...SIZES[kind],
    "Only SVG elements and one <style>. No script, no foreignObject, no HTML, no links (the whole image is already one), no external files or fonts. Quote every attribute.",
    "It has to look good on a white page and on a black page.",
    "Use font-family: Poppins, sans-serif (400 to 700).",
    'To move something that is also placed, wrap it: put the position in transform="translate(...)" on an outer <g> and the animation on an inner <g>.',
  ]
  const lines =
    'Text does not wrap in SVG, so both texts also come in lines. The title, in up to 2 lines of 16 letters: {{#title_lines 2}}<text x="24" y="{{i * 30 + 64}}" font-size="{{fit(26, 200, text)}}">{{text}}</text>{{/title_lines}}. The description right below it, in up to 3 lines of 24 letters: {{#description_lines 3}}<text x="24" y="{{title_rows * 30 + i * 19 + 56}}" font-size="14">{{text}}</text>{{/description_lines}}. Inside a block {{text}} is one line and {{i}} is 0, 1, 2; {{title_rows}} and {{description_rows}} are how many lines there are, 1 or more for the title and 0 or more for the description.'
  const writing = [
    "{{title}} writes the value, in a text or in an attribute. {{description|40}} cuts it at 40 letters.",
    ...(kind === "banner" ? [lines] : []),
    ...(kind === "banner" ? [] : ["There is nothing to wrap: the button is as wide as its title."]),
    "fit(26, 200, text) is 26, or smaller when that text would be wider than 200 at 26.",
    "Math works inside the braces: {{title_rows * 14 + 40}}, with + - * / % ( ) sqrt() min() max() round() width(text, size). There is no if.",
    'Images: <image href="{{icon}}" .../> is the site\'s square icon and <image href="{{image}}" preserveAspectRatio="xMidYMid slice" .../> a wide picture of its page. Use a clipPath for rounded corners. An image that is "(empty)" today draws nothing: do not depend on it.',
    `Let me adjust it without code. Write these where they are first used, then {{$name}} anywhere else: {{$color "Color" = @color}} is a color picker that starts as the site's color, {{$icon "Icon" = @icon}} a picture I can change, {{$night "Night sky" = #26304f}} any other color, {{$words "Words" = Hello}} a text (no quotes). 2 to 4 settings in all. Write the labels in ${language}.`,
    "{{ink($color)}} is white or black, whichever reads on that color: use it for a text over a color I can change.",
  ]
  const variables = SINGLE.map((name) => `${name} = ${today(name, values[name] as DrawingValue)}`)
  const section = (title: string, list: string[]) => `${title}\n${list.map((line) => `- ${line}`).join("\n")}`
  const what = kind === "banner" ? "one animated banner" : "one small animated button (a pill)"

  return [
    `Draw ${what} for my website, as a single SVG for my GitHub profile README. My idea: ${idea}`,
    "It is a template: WeebProfile fills in the texts, the color and the pictures of my site.",
    section("RULES", rules),
    section("VARIABLES (write them inside double braces)", writing),
    section("MY SITE, with what it says today", variables),
  ].join("\n\n")
}
