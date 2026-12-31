import { checkDrawing, DrawingError, MAX_FIELDS, MAX_TEXT_FIELD_CHARS } from "@weeb/weeb-plugins/custom"

/**
 * What may be stored of a plugin's Custom section: `custom_svg`, `custom_fields` and
 * `custom_design`. The filter runs again every time a card is drawn (the engine), so this
 * is what keeps the stored row clean and tells the person what is wrong before it is saved.
 *
 * Nothing here writes a log: the drawing is the person's, and a refusal is a 400, which
 * error_log does not record.
 */

export type CheckedDrawings = { ok: true; pluginsConfig: Record<string, unknown> } | { ok: false; response: Response }

/** Of a setting's name and of a design's id. */
const MAX_NAME_CHARS = 60

class WrongValue extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** `value` with each of its members changed: the same object when none of them does. */
function changed<T>(value: T, change: (member: unknown) => unknown): T {
  if (typeof value !== "object" || value === null) return value
  const members = value as Record<string, unknown>
  let copy = members
  for (const [key, member] of Object.entries(value)) {
    const next = change(member)
    if (next === member) continue
    if (copy === members) copy = (Array.isArray(value) ? [...value] : { ...members }) as Record<string, unknown>
    copy[key] = next
  }
  return copy as T
}

function isFieldValue(value: unknown): boolean {
  return Number.isFinite(value) || (typeof value === "string" && value.length <= MAX_TEXT_FIELD_CHARS)
}

function areFields(value: unknown): boolean {
  if (!isRecord(value)) return false
  const entries = Object.entries(value)
  return (
    entries.length <= MAX_FIELDS &&
    entries.every(([name, field]) => name.length <= MAX_NAME_CHARS && isFieldValue(field))
  )
}

function checkOptions(options: unknown): unknown {
  if (!isRecord(options)) return options
  const { custom_svg: drawing, custom_fields: fields, custom_design: design } = options

  if (design != null && !(typeof design === "string" && design.length <= MAX_NAME_CHARS)) {
    throw new WrongValue(`custom_design must be a text of up to ${MAX_NAME_CHARS} characters`)
  }
  if (fields != null && !areFields(fields)) {
    throw new WrongValue(
      `custom_fields must hold up to ${MAX_FIELDS} settings: names of up to ${MAX_NAME_CHARS} characters, ` +
        `each a number or a text of up to ${MAX_TEXT_FIELD_CHARS}`
    )
  }
  if (drawing == null) return options
  if (typeof drawing !== "string") throw new WrongValue("custom_svg must be a text")
  if (!drawing.trim()) return options

  const { text } = checkDrawing(drawing)
  return text === drawing ? options : { ...options, custom_svg: text }
}

/**
 * The generator lays `sectionConfigs[*]` and `fields` over the root of a plugin's config
 * (svg-generator, react-renderer), so the keys count in any of the three places.
 */
function checkPlugin(config: unknown): unknown {
  const checked = checkOptions(config)
  if (!isRecord(checked)) return checked
  const sectionConfigs = changed(checked.sectionConfigs, checkOptions)
  const fields = checkOptions(checked.fields)
  if (sectionConfigs === checked.sectionConfigs && fields === checked.fields) return checked
  return {
    ...checked,
    ...(sectionConfigs !== checked.sectionConfigs && { sectionConfigs }),
    ...(fields !== checked.fields && { fields }),
  }
}

const refused = (body: Record<string, unknown>): CheckedDrawings => ({
  ok: false,
  response: Response.json(body, { status: 400 }),
})

/** The plugins config to store: each Custom drawing checked, or a 400 that says which one is wrong and where. */
export function checkDrawings(pluginsConfig: Record<string, unknown>): CheckedDrawings {
  let plugin = ""
  try {
    let checked = pluginsConfig
    for (const [name, config] of Object.entries(pluginsConfig)) {
      plugin = name
      const next = checkPlugin(config)
      if (next !== config) checked = { ...checked, [name]: next }
    }
    return { ok: true, pluginsConfig: checked }
  } catch (error) {
    if (error instanceof DrawingError) {
      const { message, code, line, detail } = error
      return refused({ error: message, drawing: { plugin, code, line, detail } })
    }
    if (error instanceof WrongValue) return refused({ error: `${plugin}: ${error.message}` })
    throw error
  }
}
