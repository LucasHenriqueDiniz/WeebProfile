import {
  checkDrawing,
  DrawingError,
  fieldsOf,
  MAX_FIELDS,
  MAX_ITEM_IMAGE_BYTES,
  MAX_TEXT_FIELD_CHARS,
  validImageDataUri,
} from "@weeb/weeb-plugins/custom"

/**
 * What may be stored of a plugin's drawings: `custom_svg`, `custom_svg_narrow` (the phone
 * version), `custom_fields`, `custom_own_fields` and `custom_design`, in its Custom section or in
 * an item of a list (a website with a drawing of its own). The filter runs again every time a card
 * is drawn (the engine), so this is what keeps the stored row clean and tells the person what is
 * wrong before it is saved.
 *
 * Nothing here writes a log: the drawing is the person's, and a refusal is a 400, which
 * error_log does not record.
 */

export type CheckedDrawings = { ok: true; pluginsConfig: Record<string, unknown> } | { ok: false; response: Response }

/** Of a setting's name and of a design's id. */
const MAX_NAME_CHARS = 60

/** A D1 row holds 2 000 000 bytes, and the card's other columns, each at its limit, take up to 130 000. */
const MAX_CARD_BYTES = 1_850_000

const DRAWING_KEYS = ["custom_svg", "custom_svg_narrow"]
/** The settings of what is shown, and of the person's drawing while a design is. */
const FIELD_KEYS = ["custom_fields", "custom_own_fields"]

class WrongValue extends Error {}

/** Where the wrong value is, added to the error on its way out: an item of a list, a phone version. */
interface Located {
  list?: string
  item?: number
  narrow?: true
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** `value` with each of its members changed: the same object when none of them does. */
function changed<T>(value: T, change: (member: unknown, key: string) => unknown): T {
  if (typeof value !== "object" || value === null) return value
  const members = value as Record<string, unknown>
  let copy = members
  for (const [key, member] of Object.entries(value)) {
    const next = change(member, key)
    if (next === member) continue
    if (copy === members) copy = (Array.isArray(value) ? [...value] : { ...members }) as Record<string, unknown>
    copy[key] = next
  }
  return copy as T
}

/** A picture uploaded in the wizard, kept in the config as a data URI. */
function isPicture(value: unknown): boolean {
  return validImageDataUri(value, MAX_ITEM_IMAGE_BYTES) !== null
}

function isFieldValue(value: unknown): boolean {
  if (typeof value === "string") return value.length <= MAX_TEXT_FIELD_CHARS || isPicture(value)
  return Number.isFinite(value)
}

function areFields(value: unknown): boolean {
  if (!isRecord(value)) return false
  const entries = Object.entries(value)
  return (
    entries.length <= MAX_FIELDS &&
    entries.every(([name, field]) => name.length <= MAX_NAME_CHARS && isFieldValue(field))
  )
}

function checkDrawingText(options: Record<string, unknown>, key: string): string | undefined {
  const drawing = options[key]
  if (drawing == null) return undefined
  if (typeof drawing !== "string") throw new WrongValue(`${key} must be a text`)
  if (!drawing.trim()) return undefined
  // The card is drawn with these settings. Without a phone version that does not take them it is
  // drawn all the same, and with a design on it they are the design's.
  const drawn = key === "custom_svg" && options.custom_design === "own"
  return checkDrawing(drawing, drawn ? fieldsOf(options.custom_fields) : {}).text
}

function checkOptions(options: unknown): unknown {
  if (!isRecord(options)) return options
  const { custom_design: design } = options

  if (design != null && !(typeof design === "string" && design.length <= MAX_NAME_CHARS)) {
    throw new WrongValue(`custom_design must be a text of up to ${MAX_NAME_CHARS} characters`)
  }
  for (const key of FIELD_KEYS) {
    if (options[key] == null || areFields(options[key])) continue
    throw new WrongValue(
      `${key} must hold up to ${MAX_FIELDS} settings: names of up to ${MAX_NAME_CHARS} characters, ` +
        `each a number, a picture or a text of up to ${MAX_TEXT_FIELD_CHARS}`
    )
  }

  let checked = options
  for (const key of DRAWING_KEYS) {
    let text: string | undefined
    try {
      text = checkDrawingText(options, key)
    } catch (error) {
      throw key === "custom_svg_narrow" ? Object.assign(error as Error, { narrow: true }) : error
    }
    if (text !== undefined && text !== options[key]) checked = { ...checked, [key]: text }
  }
  return checked
}

/** A list of items, such as websites_items: each may have a drawing of its own. */
function checkList(items: unknown[], list: string): unknown[] {
  return changed(items, (item, index) => {
    try {
      return checkOptions(item)
    } catch (error) {
      throw Object.assign(error as Error, { list, item: Number(index) })
    }
  })
}

/** Options, and the lists next to them. */
function checkRecord(record: unknown): unknown {
  const checked = checkOptions(record)
  if (!isRecord(checked)) return checked
  return changed(checked, (value, key) => (Array.isArray(value) ? checkList(value, key) : value))
}

/**
 * The generator lays `sectionConfigs[*]` and `fields` over the root of a plugin's config
 * (svg-generator, react-renderer), and a plugin reads `nonEssential` before the root, so the
 * keys count in any of those places.
 */
function checkPlugin(config: unknown): unknown {
  return changed(checkRecord(config), (value, key) => {
    if (key === "sectionConfigs") return changed(value, checkRecord)
    return key === "fields" || key === "nonEssential" ? checkRecord(value) : value
  })
}

/** Whether there is a drawing anywhere in the config, or a picture of one's settings. */
function holdsDrawing(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false
  return Object.entries(value).some(([key, member]) => {
    if (DRAWING_KEYS.includes(key)) return typeof member === "string" && member.trim() !== ""
    if (FIELD_KEYS.includes(key) && isRecord(member)) return Object.values(member).some(isPicture)
    return holdsDrawing(member)
  })
}

const refused = (body: Record<string, unknown>): CheckedDrawings => ({
  ok: false,
  response: Response.json(body, { status: 400 }),
})

/** The plugins config to store: each drawing checked, or a 400 that says which one is wrong and where. */
export function checkDrawings(pluginsConfig: Record<string, unknown>): CheckedDrawings {
  let plugin = ""
  let checked = pluginsConfig
  try {
    for (const [name, config] of Object.entries(pluginsConfig)) {
      plugin = name
      const next = checkPlugin(config)
      if (next !== config) checked = { ...checked, [name]: next }
    }
  } catch (error) {
    if (error instanceof DrawingError) {
      const { message, code, line, detail } = error
      const { item, narrow } = error as Located
      return refused({ error: message, drawing: { plugin, item, narrow, code, line, detail } })
    }
    if (error instanceof WrongValue) {
      const { list, item } = error as Located
      const where = list === undefined ? "" : `${list}[${item}]: `
      return refused({ error: `${plugin}: ${where}${error.message}` })
    }
    throw error
  }

  // Only with drawings: they are what can take a card past what its row holds.
  if (holdsDrawing(checked)) {
    const bytes = new TextEncoder().encode(JSON.stringify(checked)).length
    if (bytes > MAX_CARD_BYTES) {
      return refused({
        error:
          `This card is too large to save: ${Math.ceil(bytes / 1000)} KB, and the limit is ` +
          `${MAX_CARD_BYTES / 1000} KB. Use smaller pictures or fewer drawings.`,
        code: "CARD_TOO_LARGE",
      })
    }
  }
  return { ok: true, pluginsConfig: checked }
}
