/**
 * Which of Poppins' four weights the texts of a drawing write in, so that a file of its own
 * carries only those. It may count one weight too many, never one too few.
 */
import { TEXT_ELEMENTS } from "./svg-names"
import { readSvg, type XmlElement } from "./svg-reader"

const FACES = [400, 500, 600, 700]

/** The face a browser takes for a weight when Poppins has only these four (CSS font matching). */
const faceOf = (weight: number) => FACES.find((face) => weight <= face) ?? 700

const NUMBER = /^\+?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/
const SIZE = /^(?:(?:\d*\.)?\d+(?:[a-z]+|%)|(?:x{1,3}-)?(?:small|large)|medium|smaller|larger|0)(?:\/.*)?$/
const SYSTEM_FONTS = /^(?:caption|icon|menu|message-box|small-caption|status-bar)$/

const clean = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s*!\s*important$/, "")

/** The faces of a `font-weight`. */
function weightsOf(value: string): number[] {
  const written = clean(value)
  if (written === "normal") return [400]
  if (written === "bold") return [700]
  const number = NUMBER.test(written) ? Number(written) : NaN
  return number >= 1 && number <= 1000 ? [faceOf(number)] : FACES
}

/** The faces of a `font` shorthand: what is not said in it is 400. */
function shorthandWeights(value: string): number[] {
  const written = clean(value)
  if (written.includes("(") || SYSTEM_FONTS.test(written)) return FACES
  const words = written.split(/\s+/)
  const size = words.findIndex((word) => SIZE.test(word))
  if (size < 0) return FACES
  const before = words.slice(0, size)
  if (before.includes("bolder") || before.includes("lighter")) return FACES
  if (before.includes("bold")) return [700]
  const number = before.find((word) => NUMBER.test(word))
  return number === undefined ? [400] : weightsOf(number)
}

const ONE_FAMILY = String.raw`(?:"[^"]*"|'[^']*'|-?[a-z_\u0080-\uffff][\w\u0080-\uffff-]*(?:\s+-?[a-z_\u0080-\uffff][\w\u0080-\uffff-]*)*)`
const FAMILY_LIST = new RegExp(`^${ONE_FAMILY}(?:\\s*,\\s*${ONE_FAMILY})*$`)
const UNKNOWN_FAMILY = /poppins|var\(|\\|^(?:inherit|initial|unset|revert|revert-layer)$/

/** Whether a `font-family` may end in Poppins: what is not a plain list of other fonts may. */
const mayBePoppins = (value: string) => {
  const written = clean(value)
  return UNKNOWN_FAMILY.test(written) || !FAMILY_LIST.test(written)
}

/** What an element says of its text; `undefined` leaves it to the one above. */
interface Says {
  weights?: number[]
  poppins?: boolean
}

const attribute = (element: XmlElement, name: string) => element.attributes.find((each) => each.name === name)?.value

/** A `font` shorthand names its font last: it is Poppins only where it says so, or cannot be read. */
const shorthandMayBePoppins = (value: string) => /poppins|var\(|\\/i.test(value)

function says(element: XmlElement): Says {
  const own: Says = {}
  for (const declaration of (attribute(element, "style") ?? "").split(";")) {
    const colon = declaration.indexOf(":")
    if (colon < 0) continue
    const property = clean(declaration.slice(0, colon))
    const value = clean(declaration.slice(colon + 1))
    if (value === "inherit") continue
    if (property === "font-weight") own.weights = [...(own.weights ?? []), ...weightsOf(value)]
    if (property === "font-family") own.poppins = own.poppins || mayBePoppins(value)
    if (property === "font") {
      own.weights = [...(own.weights ?? []), ...shorthandWeights(value)]
      own.poppins = own.poppins || shorthandMayBePoppins(value)
    }
  }
  const weight = attribute(element, "font-weight")
  if (own.weights === undefined && weight !== undefined && clean(weight) !== "inherit") own.weights = weightsOf(weight)
  const family = clean(attribute(element, "font-family") ?? "")
  if (own.poppins === undefined && family && family !== "inherit") own.poppins = mayBePoppins(family)
  return own
}

/** What a drawing says of its texts from anywhere: stylesheets and animations. */
interface Anywhere {
  weights: Set<number>
  poppins: boolean
  /** A weight that moves goes through the faces between the ones it is given. */
  moving: boolean
}

const textOf = (element: XmlElement) =>
  element.children.map((child) => (child.kind === "text" ? child.value : "")).join("")

const DECLARATION = /(?<![\w.#-])(font-weight|font-family|font)\s*:\s*([^;{}]*)/gi
const KEYFRAMES = /@(?:-webkit-)?keyframes\b[^{]*\{/gi

/** Whether a font is set inside some `@keyframes`. */
function movesFont(css: string): boolean {
  for (const match of css.matchAll(KEYFRAMES)) {
    let depth = 1
    let at = match.index + match[0].length
    const from = at
    for (; at < css.length && depth > 0; at++) {
      if (css[at] === "{") depth++
      else if (css[at] === "}") depth--
    }
    if (/(?<![\w-])font(?:-weight)?\s*:/i.test(css.slice(from, at))) return true
  }
  return false
}

function readStylesheet(css: string, into: Anywhere): void {
  for (const [, property = "", value = ""] of css.matchAll(DECLARATION)) {
    const name = property.toLowerCase()
    if (name === "font-weight") for (const face of weightsOf(value)) into.weights.add(face)
    if (name === "font") {
      for (const face of shorthandWeights(value)) into.weights.add(face)
      into.poppins ||= shorthandMayBePoppins(value)
    }
    if (name === "font-family") into.poppins ||= /poppins|var\(|\\|inherit|initial|unset|revert/i.test(value)
  }
  into.moving ||= movesFont(css)
}

const ANIMATIONS = new Set(["animate", "set", "animateTransform"])

function readAnimation(element: XmlElement, into: Anywhere): void {
  const target = attribute(element, "attributeName")?.trim()
  if (target === "font-family") into.poppins = true
  if (target !== "font-weight") return
  into.moving = true
  if (attribute(element, "by") !== undefined) for (const face of FACES) into.weights.add(face)
  for (const name of ["from", "to", "values"]) {
    for (const value of attribute(element, name)?.split(";") ?? []) {
      if (value.trim()) for (const face of weightsOf(value)) into.weights.add(face)
    }
  }
}

/** A text of the drawing: its weights, and whether an ancestor's font leaves Poppins to it. */
interface Text {
  weights: number[]
  poppins: boolean
}

interface Visit {
  element: XmlElement
  inherited: Text
  /** Reached through a `use`: a `symbol` is drawn only this way. */
  used: boolean
}

/** Every text of the drawing with what it inherits, where it is written and where it is drawn again. */
function textsOf(root: XmlElement, anywhere: Anywhere): Text[] {
  const ids = new Map<string, XmlElement>()
  const all = [root]
  for (const element of all) {
    const id = attribute(element, "id")
    if (id !== undefined && !ids.has(id)) ids.set(id, element)
    if (element.name === "style") readStylesheet(textOf(element), anywhere)
    if (ANIMATIONS.has(element.name)) readAnimation(element, anywhere)
    for (const child of element.children) if (child.kind === "element") all.push(child)
  }

  const texts: Text[] = []
  const followed = new Set<string>()
  // A stack, not recursion: a chain of `use` is as long as the drawing has elements
  const next: Visit[] = [{ element: root, inherited: { weights: [400], poppins: true }, used: false }]
  for (let visit = next.pop(); visit; visit = next.pop()) {
    const { element, inherited, used } = visit
    if (element.name === "style" || (element.name === "symbol" && !used)) continue
    const own = says(element)
    const here = { weights: own.weights ?? inherited.weights, poppins: own.poppins ?? inherited.poppins }
    if (TEXT_ELEMENTS.has(element.name) && textOf(element).trim()) texts.push(here)
    for (const child of element.children) {
      if (child.kind === "element") next.push({ element: child, inherited: here, used: false })
    }
    if (element.name !== "use") continue
    const href = attribute(element, "href")?.slice(1) ?? ""
    const target = ids.get(href)
    const key = `${href} ${here.weights.join()} ${here.poppins}`
    if (!target || followed.has(key)) continue
    followed.add(key)
    next.push({ element: target, inherited: here, used: true })
  }
  return texts
}

/** The weights, lightest first, of a drawing as the engine writes it. */
export function fontWeights(svg: string): number[] {
  const { root } = readSvg(svg, { lineOf: () => 0 })
  const anywhere: Anywhere = { weights: new Set(), poppins: false, moving: false }
  const texts = textsOf(root, anywhere).filter((text) => anywhere.poppins || text.poppins)
  if (!texts.length) return []
  const found = new Set([...anywhere.weights, ...texts.flatMap((text) => text.weights)])
  if (!anywhere.moving) return FACES.filter((face) => found.has(face))
  const lightest = Math.min(...found)
  const heaviest = Math.max(...found)
  return FACES.filter((face) => face >= lightest && face <= heaviest)
}
