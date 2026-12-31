/** What a drawing can write, as the editor lists it, and what of it a drawing asks for in vain. */
import type { DrawingItem, DrawingValue, DrawingValues, ListFields } from "@weeb/weeb-plugins/custom"

export const isPicture = (value: unknown): boolean => typeof value === "string" && /^(data:image\/|https?:)/.test(value)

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
  const picture = isPicture(value)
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
  { missing, reads }: { missing: string[]; reads: ReadonlySet<string> },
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
  const unknown = missing.find((path) => !known.has(head(path)))
  if (unknown) return { kind: "unknown", name: unknown }
  if (!theirs) return undefined
  const absent = missing.find(
    (path) => (Object.hasOwn(sample, head(path)) || Object.hasOwn(items, head(path))) && isEmpty(values[head(path)])
  )
  const blank = absent ?? [...reads].find((name) => values[name] === "" && sample[name] !== "")
  return blank ? { kind: "absent", name: blank } : undefined
}
