/** What a drawing can write, as the editor lists it, and what of it a drawing asks for in vain. */
import type { DrawingField, DrawingItem, DrawingValue, DrawingValues, ListFields } from "@weeb/weeb-plugins/custom"

export const isPicture = (value: unknown): boolean => typeof value === "string" && /^(data:image\/|https?:)/.test(value)

/** A site's address is one too, and is not a picture. */
const holdsPicture = (name: string, value: unknown): boolean => name !== "url" && isPicture(value)

export const isColor = (value: unknown): boolean =>
  typeof value === "string" && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)

/** A setting that starts as a variable holding a color or a picture, and takes one of the person's. */
export interface OwnSetting {
  kind: "color" | "picture"
  /** The declared variable. */
  variable: string
  /** What the variable holds today. A color the person's data lacks is the sample's. */
  today?: string
}

export function ownSetting(field: DrawingField, values: DrawingValues, sample: DrawingValues): OwnSetting | undefined {
  if (field.type !== "data") return undefined
  const variable = field.value.slice(1)
  const [now, example] = [values[variable], sample[variable]]
  for (const held of [now, example]) {
    if (isColor(held)) return { kind: "color", variable, today: held as string }
    if (holdsPicture(variable, held)) {
      return { kind: "picture", variable, today: isPicture(now) ? (now as string) : undefined }
    }
  }
  return undefined
}

const isEmpty = (value: unknown): boolean =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0)

export interface Variable {
  name: string
  /** As it is today; none when it is empty. */
  today?: string
  picture: boolean
}

export interface ListVariable {
  name: string
  count: number
  /** With the values of the first item. */
  fields: Variable[]
}

function variable(name: string, value: DrawingValue | DrawingItem[]): Variable {
  const picture = holdsPicture(name, value)
  const today = isEmpty(value) || picture ? undefined : String(value).slice(0, 40)
  return { name, today, picture }
}

/**
 * The single values and the lists. `known` gives the names (the sample has them all),
 * `values` what they hold today.
 */
export function drawingVariables(
  values: DrawingValues,
  known: DrawingValues,
  items: ListFields
): { single: Variable[]; lists: ListVariable[] } {
  const names = [...new Set([...Object.keys(known), ...Object.keys(values)])]
  return {
    single: names.filter((name) => !Object.hasOwn(items, name)).map((name) => variable(name, values[name])),
    lists: Object.entries(items).map(([name, fields]) => {
      const value = values[name]
      const list = Array.isArray(value) ? value : []
      const first: DrawingItem = list[0] ?? {}
      return { name, count: list.length, fields: fields.map((field) => variable(field, first[field])) }
    }),
  }
}

const LOOP_NAMES = ["i", "n", "total", "value", "repeat"]

export interface Unwritten {
  kind: "unknown" | "absent"
  /** The name as the drawing asked for it. */
  name: string
}

/**
 * Of what a drawing asked for in vain, the name to tell about: one the plugin does not have comes
 * before one the account has empty. `missing` is `drawCustom`'s, `reads` the names of `drawingUse`:
 * an empty text is not missing, and shows nothing all the same.
 */
export function unwritten(
  /** `declared` is what the drawing asks for with no setting given; `reads`, with today's. */
  {
    missing,
    reads,
    declared = reads,
  }: { missing: string[]; reads: ReadonlySet<string>; declared?: ReadonlySet<string> },
  { sample, values, items }: { sample: DrawingValues; values: DrawingValues; items: ListFields },
  /** The values are the person's own: with sample data nothing is said about their account. */
  theirs: boolean
): Unwritten | undefined {
  const fields = Object.values(items).flat()
  const known = new Set([
    ...Object.keys(sample),
    ...Object.keys(values),
    ...Object.keys(items),
    ...fields,
    ...LOOP_NAMES,
  ])
  // Before the sample arrives nothing is known, so nothing is called unknown
  if (Object.keys(sample).length === 0) return undefined
  const head = (path: string) => path.split(".")[0]!
  // A drawing that reads a site's icon and its letter writes one in the other's place: nothing lacks
  const pair = declared.has("icon") && declared.has("letter")
  const replaced = (name: string) =>
    pair && ((name === "letter" && !isEmpty(values.icon)) || (name === "icon" && !isEmpty(values.letter)))
  const unknown = missing.find((path) => !known.has(head(path)))
  if (unknown) return { kind: "unknown", name: unknown }
  if (!theirs) return undefined
  const absent = missing.find(
    (path) =>
      !replaced(head(path)) &&
      (Object.hasOwn(sample, head(path)) || Object.hasOwn(items, head(path))) &&
      isEmpty(values[head(path)])
  )
  const blank = absent ?? [...reads].find((name) => values[name] === "" && sample[name] !== "")
  return blank ? { kind: "absent", name: blank } : undefined
}
