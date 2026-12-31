/** The filter: a tree goes in, markup made only of what is on the allow lists comes out. */
import {
  type CssContext,
  filterDeclarations,
  filterStylesheet,
  filterValue,
  keyframeNames,
  type PaintRule,
  type RemovedPart,
  scopedName,
} from "./css-filter"
import { DrawingError } from "./drawing-error"
import { MAX_OCTAVES, MAX_REMOVED_PARTS, MAX_RULE_MATCHES, MAX_SHAPES } from "./limits"
import { countShapes, type RefKind, type ShapeNode } from "./shape-count"
import {
  ANIMATABLE,
  ANIMATION_ELEMENTS,
  ANIMATION_VALUES,
  ATTRIBUTES,
  COPYING_ELEMENTS,
  CSS_VALUE_ATTRIBUTES,
  EDITOR_PREFIXES,
  ELEMENTS,
  LOCAL_HREF_ELEMENTS,
  NOTE_ELEMENTS,
  OPENED_ELEMENTS,
  SHAPE_ELEMENTS,
  TEXT_ELEMENTS,
} from "./svg-names"
import type { XmlElement } from "./svg-reader"

export const localName = (name: string) => name.slice(name.lastIndexOf(":") + 1)
export const canonicalName = (name: string) => (name === "xlink:href" ? "href" : name)
export const isEventAttribute = (name: string) => /^on/i.test(localName(name))
export const attributeOf = (element: XmlElement, name: string) =>
  element.attributes.find((attribute) => attribute.name === name)?.value

/** Editor bookkeeping: left out of a card without a word. */
export function isBookkeeping(name: string): boolean {
  const colon = name.indexOf(":")
  return name === "metadata" || (colon > 0 && EDITOR_PREFIXES.has(name.slice(0, colon)))
}

export function forbiddenAnimation(element: XmlElement): string | null {
  if (!ANIMATION_ELEMENTS.has(element.name)) return null
  const target = attributeOf(element, "attributeName")
  return target === undefined || ANIMATABLE.has(target.trim()) ? null : `attributeName="${target.slice(0, 40)}"`
}

const LOCAL_REFERENCE = /^#[^\s"'()<>\\]+$/
const RASTER = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/]*={0,2})$/i

/** `#id` where an element may point inside the drawing, or a raster data URI on an image. */
export function embeddedHref(element: string, value: string): { local: string } | { image: string } | null {
  if (LOCAL_HREF_ELEMENTS.has(element) && LOCAL_REFERENCE.test(value)) return { local: value.slice(1) }
  if (element !== "image" || value.slice(0, 5).toLowerCase() !== "data:") return null
  const match = RASTER.exec(value.replace(/\s+/g, ""))
  if (!match) return null
  const type = match[1]!.toLowerCase()
  return { image: `data:image/${type === "jpg" ? "jpeg" : type};base64,${match[2]}` }
}

export const encodeText = (text: string) => text.replace(/[&<>]/g, (c) => TEXT_ESCAPES[c]!)
export const encodeAttribute = (value: string) => value.replace(/[&<>"'\n\r\t]/g, (c) => ATTRIBUTE_ESCAPES[c]!)

const TEXT_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" }
const ATTRIBUTE_ESCAPES: Record<string, string> = {
  ...TEXT_ESCAPES,
  '"': "&quot;",
  "'": "&#39;",
  "\n": "&#10;",
  "\r": "&#13;",
  "\t": "&#9;",
}

export interface FilterOptions {
  scope: string
  /** Remote image addresses that may be drawn: the sample data of the editor. */
  images: ReadonlySet<string>
}

export interface Filtered {
  /** The root's own attributes, `class` apart. */
  rootAttributes: [string, string][]
  rootClasses: string[]
  content: string
  removed: RemovedPart[]
}

/** Set by the card, not by the author. */
const ROOT_OWN = new Set(["width", "height", "x", "y", "preserveAspectRatio", "viewBox"])
const MOVING_ELEMENTS = new Set(["animateMotion", "animateTransform"])
const URL_OR_ESCAPE = /url\s*\(|\\/i
/** `fish.end`, `button.click + 0.5s`, `fish.repeat(2)`: an element, and what happens to it. */
const TIMED_BY = /^(.+)(\.[A-Za-z]+(?:\(\d+\))?(?:\s*[+-]\s*[\d:.]+[a-z]*)?)$/
const NUMBERS = /[-+]?(?:\d*\.\d+|\d+)/g

interface Painted {
  node: ShapeNode
  type: string
  id?: string
  classes: Set<string>
}

const RANK: Record<RefKind, number> = { once: 0, shape: 1, vertex: 2 }

function refKind(property: string): RefKind {
  if (property === "fill" || property === "stroke" || property.startsWith("--")) return "shape"
  return /^marker(?:-(?:start|mid|end))?$/.test(property) ? "vertex" : "once"
}

/** Keeps the heaviest way an id is painted with. True when the id is new. */
function strongest(refs: Map<string, RefKind>, id: string, kind: RefKind): boolean {
  const known = refs.get(id)
  if (known === undefined || RANK[kind] > RANK[known]) refs.set(id, kind)
  return known === undefined
}

function vertexCount(element: XmlElement): number {
  if (element.name === "line") return 2
  const list = element.name === "path" ? "d" : element.name === "polyline" || element.name === "polygon" ? "points" : ""
  if (!list) return 0
  return Math.max(1, Math.ceil((attributeOf(element, list)?.match(NUMBERS)?.length ?? 0) / 2))
}

function styleText(element: XmlElement): string {
  return element.children.map((child) => (child.kind === "text" ? child.value : "")).join("")
}

function declaredKeyframes(root: XmlElement): Set<string> {
  const names = new Set<string>()
  const walk = (element: XmlElement) => {
    if (element.name === "style") for (const name of keyframeNames(styleText(element))) names.add(name)
    for (const child of element.children) if (child.kind === "element") walk(child)
  }
  walk(root)
  return names
}

class Filter {
  private readonly removed = new Map<string, RemovedPart>()
  private readonly painted: Painted[] = []
  private readonly paint: PaintRule[] = []
  private readonly ids = new Map<string, ShapeNode>()
  private readonly animated: { target: string; refs: [string, RefKind][] }[] = []
  private readonly css: CssContext
  private collect: (id: string, property: string) => void = () => {}
  private rootId?: string

  constructor(
    private readonly options: FilterOptions,
    keyframes: ReadonlySet<string>
  ) {
    this.css = {
      scope: options.scope,
      keyframes,
      report: (part) => this.report(part),
      ref: (id, property) => this.collect(id, property),
    }
  }

  run(root: XmlElement): Filtered {
    const painted = this.newPainted(root)
    painted.classes.add(this.options.scope)
    const attributes = this.attributes(root, painted, (name) => !ROOT_OWN.has(name))
    this.rootId = painted.id
    const content = this.children(root, painted, root.name, true)
    this.applyRules()
    if (countShapes(painted.node, this.ids) > MAX_SHAPES) throw new DrawingError("too_many_shapes")
    return {
      rootAttributes: attributes.filter(([name]) => name !== "class"),
      rootClasses: [...painted.classes],
      content,
      removed: [...this.removed.values()],
    }
  }

  private report(part: RemovedPart): void {
    if (this.removed.size < MAX_REMOVED_PARTS) this.removed.set(`${part.kind} ${part.name}`, part)
  }

  private newPainted(element: XmlElement): Painted {
    const node: ShapeNode = {
      children: [],
      refs: new Map(),
      isShape: SHAPE_ELEMENTS.has(element.name),
      vertices: vertexCount(element),
    }
    const painted = { node, type: element.name, classes: new Set<string>() }
    this.painted.push(painted)
    return painted
  }

  private children(element: XmlElement, parent: Painted, within: string, isRoot: boolean): string {
    let out = ""
    for (const child of element.children) {
      if (child.kind === "element") out += this.element(child, parent, within, isRoot)
      else if (TEXT_ELEMENTS.has(within)) out += encodeText(child.value)
    }
    return out
  }

  private element(element: XmlElement, parent: Painted, within: string, inRoot: boolean): string {
    const { name } = element
    if (OPENED_ELEMENTS.has(name)) return this.children(element, parent, within, inRoot)
    if (NOTE_ELEMENTS.has(name) || isBookkeeping(name)) return ""
    if (!ELEMENTS.has(name)) {
      this.report({ kind: "element", name: name.slice(0, 80) })
      return ""
    }
    const forbidden = forbiddenAnimation(element)
    if (forbidden) {
      this.report({ kind: "attribute", name: forbidden })
      return ""
    }
    if (MOVING_ELEMENTS.has(name) && this.movesRoot(element, inRoot)) return ""

    const painted = this.newPainted(element)
    parent.node.children.push(painted.node)
    const animationRefs: [string, RefKind][] = []
    const isAnimation = ANIMATION_ELEMENTS.has(name)
    const attributes = this.attributes(element, painted, () => true, isAnimation ? animationRefs : undefined)
    if (animationRefs.length) this.animate(element, parent, animationRefs)
    const content = name === "style" ? this.style(element) : this.children(element, painted, name, false)
    const written = attributes.map(([key, value]) => ` ${key}="${encodeAttribute(value)}"`).join("")
    return content ? `<${name}${written}>${content}</${name}>` : `<${name}${written}/>`
  }

  /** The id an animation points to, or `undefined` when it acts on its parent: read as `href` writes it. */
  private targetOf(element: XmlElement): string | undefined {
    const href = element.attributes.find(({ name }) => canonicalName(name) === "href")?.value
    const embedded = href === undefined ? null : embeddedHref(element.name, href)
    return embedded && "local" in embedded ? scopedName(this.options.scope, embedded.local) : undefined
  }

  private movesRoot(element: XmlElement, inRoot: boolean): boolean {
    const target = this.targetOf(element)
    return target === undefined ? inRoot : target === this.rootId
  }

  /** What an animation paints is painted by what it animates. */
  private animate(element: XmlElement, parent: Painted, refs: [string, RefKind][]): void {
    const target = this.targetOf(element)
    if (target !== undefined) this.animated.push({ target, refs })
    else for (const [id, kind] of refs) strongest(parent.node.refs, id, kind)
  }

  private style(element: XmlElement): string {
    this.collect = () => {}
    const { css, paint } = filterStylesheet(styleText(element), this.css)
    for (const rule of paint) this.paint.push(rule)
    return encodeText(css)
  }

  private attributes(
    element: XmlElement,
    painted: Painted,
    wanted: (name: string) => boolean,
    animationRefs?: [string, RefKind][]
  ): [string, string][] {
    const written: [string, string][] = []
    const seen = new Set<string>()
    const animated = attributeOf(element, "attributeName")?.trim() ?? ""
    this.collect = (id, property) => {
      if (animationRefs) animationRefs.push([id, refKind(animated)])
      else strongest(painted.node.refs, id, refKind(property))
    }
    for (const attribute of element.attributes) {
      const name = canonicalName(attribute.name)
      if (seen.has(name)) continue
      seen.add(name)
      if (isEventAttribute(attribute.name)) {
        this.report({ kind: "attribute", name: attribute.name.slice(0, 80) })
        continue
      }
      if (name !== "href" && (!ATTRIBUTES.has(name) || !wanted(name))) continue
      const value =
        name === "href" ? this.href(element, painted, attribute.value) : this.value(element, name, attribute.value)
      if (value === null) continue
      if (name === "id") {
        painted.id = value
        if (!this.ids.has(value)) this.ids.set(value, painted.node)
      }
      if (name === "class") for (const token of value.split(" ")) painted.classes.add(token)
      written.push([name, value])
    }
    return written
  }

  private href(element: XmlElement, painted: Painted, value: string): string | null {
    const embedded = embeddedHref(element.name, value)
    if (embedded && "local" in embedded) {
      const id = scopedName(this.options.scope, embedded.local)
      if (element.name === "use") painted.node.uses = id
      else if (COPYING_ELEMENTS.has(element.name)) strongest(painted.node.refs, id, "once")
      return `#${id}`
    }
    if (embedded) return embedded.image
    if (element.name === "image" && this.options.images.has(value)) return value
    if (value) this.report({ kind: "link", name: value.slice(0, 80) })
    return null
  }

  private value(element: XmlElement, name: string, value: string): string | null {
    const scope = this.options.scope
    if (name === "id") return value ? scopedName(scope, value) : null
    if (name === "class") {
      const tokens = value.split(/\s+/).filter(Boolean)
      return tokens.length ? tokens.map((token) => scopedName(scope, token)).join(" ") : null
    }
    if (name === "begin" || name === "end")
      return value
        .split(";")
        .map((item) => this.time(item))
        .join(";")
    if (name === "style") return filterDeclarations(value, this.css) || null
    if (CSS_VALUE_ATTRIBUTES.has(name)) return filterValue(value, this.css, name)
    if (name === "numOctaves") {
      const octaves = Number(value)
      return Number.isFinite(octaves) ? String(Math.min(octaves, MAX_OCTAVES)) : null
    }
    if (ANIMATION_VALUES.has(name) && ANIMATION_ELEMENTS.has(element.name)) return this.animationValue(element, value)
    return URL_OR_ESCAPE.test(value) ? filterValue(value, this.css, name) : value
  }

  private animationValue(element: XmlElement, value: string): string | null {
    const target = attributeOf(element, "attributeName")?.trim() ?? ""
    const isCss = CSS_VALUE_ATTRIBUTES.has(target)
    if (!isCss && !URL_OR_ESCAPE.test(value)) return value
    const parts: string[] = []
    for (const part of value.split(";")) {
      if (!part.trim()) {
        parts.push("")
        continue
      }
      const written = filterValue(part, this.css, target)
      if (written === null || (!isCss && !written.startsWith("url(#"))) return null
      parts.push(written)
    }
    return parts.join(";")
  }

  /** A time that names another element of the drawing names it as it is written here. */
  private time(item: string): string {
    const time = item.trim()
    const [, id, event] = TIMED_BY.exec(time) ?? []
    return id === undefined ? time : scopedName(this.options.scope, id) + event
  }

  /** Gives each element what the stylesheet rules that match it paint with. */
  private applyRules(): void {
    let tried = 0
    const spend = (cost: number) => {
      tried += cost
      if (tried > MAX_RULE_MATCHES) throw new DrawingError("too_many_shapes")
    }
    for (const { target, refs } of this.animated) {
      const node = this.ids.get(target)
      if (node) for (const [id, kind] of refs) strongest(node.refs, id, kind)
    }
    const index = this.indexRules(spend)
    if (!index.size) return
    let added = 0
    for (const { node, type, id, classes } of this.painted) {
      const keys = ["*", type, ...[...classes].map((name) => `.${name}`)]
      if (id !== undefined) keys.push(`#${id}`)
      for (const key of keys) {
        for (const rule of index.get(key) ?? []) {
          spend(1 + rule.ids.length + rule.classes.length)
          const matches =
            (rule.type === undefined || rule.type === type) &&
            rule.ids.every((wanted) => wanted === id) &&
            rule.classes.every((wanted) => classes.has(wanted))
          if (matches) for (const [target, kind] of rule.refs) if (strongest(node.refs, target, kind)) added++
          spend(rule.refs.size)
          if (added > MAX_SHAPES) throw new DrawingError("too_many_shapes")
        }
      }
    }
  }

  /** Rules that ask the same of an element are merged, and listed under one thing they ask. */
  private indexRules(spend: (cost: number) => void) {
    type Rule = Omit<PaintRule, "refs"> & { refs: Map<string, RefKind> }
    const merged = new Map<string, Rule>()
    const index = new Map<string, Rule[]>()
    // The selectors of one rule share its list, which is narrowed once
    const known = new Map<PaintRule["refs"], PaintRule["refs"]>()
    for (const { type, ids, classes: written, refs } of this.paint) {
      let painting = known.get(refs)
      if (!painting) {
        const found = new Map<string, PaintRule["refs"][number]>()
        for (const ref of refs) if (this.ids.has(ref.id)) found.set(`${refKind(ref.property)} ${ref.id}`, ref)
        painting = [...found.values()]
        known.set(refs, painting)
      }
      if (!painting.length) continue
      spend(painting.length + written.length)
      const classes = [...new Set(written)]
      const signature = JSON.stringify([type, ids, classes])
      let rule = merged.get(signature)
      if (!rule) {
        rule = { type, ids, classes, refs: new Map() }
        merged.set(signature, rule)
        const key = ids[0] !== undefined ? `#${ids[0]}` : classes[0] !== undefined ? `.${classes[0]}` : (type ?? "*")
        const listed = index.get(key)
        if (listed) listed.push(rule)
        else index.set(key, [rule])
      }
      for (const ref of painting) strongest(rule.refs, ref.id, refKind(ref.property))
    }
    return index
  }
}

export function filterDrawing(root: XmlElement, options: FilterOptions): Filtered {
  return new Filter(options, declaredKeyframes(root)).run(root)
}
