/**
 * The "Custom" section of a plugin: which drawing the options ask for, what the plugin fetches
 * for it and how it is drawn. No React here: the save routes and the editor read it too.
 */
import { type CustomDrawing, drawCustom, templateText } from "./draw"
import { DrawingError } from "./drawing-error"
import {
  type DrawingUse,
  drawingUse,
  type DrawingValues,
  type FieldValues,
  type ListFields,
  parseTemplate,
  type ReadDrawingUse,
} from "./template"

/** The section's id in a card's config and in each plugin's metadata. */
export const CUSTOM_SECTION = "custom"

export interface CustomDesign {
  /** Kept in people's cards: it never changes, and a design is never taken out. */
  id: string
  name: string
  /** 415 wide. Also what a full card draws, twice as large, when there is no `full`. */
  half: string
  full?: string
}

export interface CustomSource<TConfig, TData> {
  /** What a drawing can write. Only what the plugin already fetches, and never anything of essentialConfig. */
  values: (config: TConfig, data: TData) => DrawingValues
  /** What the items of each of its lists have. */
  items: ListFields
  /** The config fetchData needs for a drawing: the sections its data comes from, and how many items. */
  fetchConfig: <T extends TConfig>(config: T, use: DrawingUse) => T
  designs: readonly CustomDesign[]
}

export interface CustomOptions {
  custom_design?: string
  custom_svg?: string
  /** A second drawing of the person's, narrower, for a phone. */
  custom_svg_narrow?: string
  custom_fields?: Record<string, unknown>
  /** The settings of the person's drawing, while the card shows a design: the editor's, never drawn. */
  custom_own_fields?: Record<string, unknown>
}

/** The settings the person gave a drawing, as far as they are a text or a number. */
export function fieldsOf(given: unknown): FieldValues {
  if (given === null || typeof given !== "object" || Array.isArray(given)) return {}
  return Object.fromEntries(
    Object.entries(given).filter(
      (entry): entry is [string, string | number] => typeof entry[1] === "string" || Number.isFinite(entry[1])
    )
  )
}

const written = (text: unknown): text is string => typeof text === "string" && text.trim() !== ""

/** Whether the options ask for the person's own drawing: chosen, and drawn. */
export const drawsOwn = (options: CustomOptions): boolean =>
  options.custom_design === "own" && written(options.custom_svg)

/** The drawing the options ask for. `own` without a drawing is the first design; an id that does not exist throws. */
export function chosenDrawing(
  options: CustomOptions,
  designs: readonly CustomDesign[],
  size: "half" | "full"
): { text: string; fields: FieldValues } {
  const { custom_design: id } = options
  const fields = fieldsOf(options.custom_fields)
  if (drawsOwn(options)) return { text: options.custom_svg!, fields }
  const design = !id || id === "own" ? designs[0]! : designs.find((each) => each.id === id)
  if (!design) throw new DrawingError("unknown_design", { detail: String(id) })
  return { text: (size === "full" && design.full) || design.half, fields }
}

/**
 * What a phone is shown: the half card with the person's narrow drawing in place of their own.
 * `narrower` says whether that is another drawing than the full card's, shown smaller.
 */
export function phoneDrawing<T extends CustomOptions>(
  options: T,
  designs: readonly CustomDesign[]
): { options: T; narrower: boolean } {
  if (drawsOwn(options)) {
    const narrow = options.custom_svg_narrow
    if (!written(narrow)) return { options, narrower: false }
    return { options: { ...options, custom_svg: narrow }, narrower: true }
  }
  const design = chosenDrawing(options, designs, "half").text
  return { options, narrower: design !== chosenDrawing(options, designs, "full").text }
}

/** What either of two drawings reads. */
export function bothUses(a: ReadDrawingUse, b: ReadDrawingUse): ReadDrawingUse {
  return {
    names: new Set([...a.names, ...b.names]),
    fields: (list) => new Set([...a.fields(list), ...b.fields(list)]),
    items: (list) => Math.max(a.items(list), b.items(list)),
  }
}

const GAP = 8

/**
 * The space above and below the drawings of a card, put in the config of each of its plugins:
 * none in a card of drawings only, which has exactly their size.
 */
export function drawingGap(
  plugins: Iterable<{ enabled?: boolean; sections?: readonly string[] } | null | undefined>
): number {
  const sections = [...plugins].flatMap((plugin) => (plugin?.enabled && plugin.sections) || [])
  return sections.length > 0 && sections.every((section) => section === CUSTOM_SECTION) ? 0 : GAP
}

/** What of a card, besides its plugins, says how it looks. */
interface CardLook {
  style?: string
  size?: string
  customCss?: string | null
  animations?: boolean
  plugins: Record<string, { enabled?: boolean; sections?: readonly string[] } | null | undefined>
}

/** Whether the card is its drawings and nothing else: anything more, the terminal's look included, keeps it a card. */
export const isOnlyDrawings = ({ style, customCss, animations, plugins }: CardLook): boolean =>
  style !== "terminal" && !customCss && animations !== true && drawingGap(Object.values(plugins)) === 0

/** Whether a phone may be shown another version of the card: the generator draws one only of these. */
export const mayHavePhoneVersion = (card: CardLook): boolean => card.size === "full" && isOnlyDrawings(card)

/**
 * What of the card changes the section, besides its options. The generator and the editor's
 * preview set the last ones.
 */
type CardConfig = CustomOptions & {
  size?: unknown
  /** The generator will draw this card for a phone too. */
  phoneVersion?: unknown
  previewImages?: unknown
  drawingGap?: unknown
  /** The person's values, in the editor only: the data there is a sample. */
  previewValues?: unknown
}

const sizeOf = (config: object): "half" | "full" => ((config as CardConfig).size === "full" ? "full" : "half")

/** The config for fetchData. Without a Custom section it is the same object. */
export function withCustomData<TConfig extends { sections?: string[] }, TData>(
  config: TConfig,
  source: CustomSource<TConfig, TData>
): TConfig {
  if (!config.sections?.includes(CUSTOM_SECTION)) return config
  const size = sizeOf(config)
  const { text, fields } = chosenDrawing(config as CustomOptions, source.designs, size)
  // Before any request: a drawing that cannot be read draws nothing whatever is fetched
  parseTemplate(templateText(text))
  let use = drawingUse(text, fields, source.items)
  // The phone version is drawn from the same data. Its drawing is not parsed here: an error in
  // it leaves out the phone version alone.
  const phone =
    (config as CardConfig).phoneVersion === true ? phoneDrawing(config as CustomOptions, source.designs) : undefined
  if (phone?.narrower) {
    use = bothUses(use, drawingUse(chosenDrawing(phone.options, source.designs, "half").text, fields, source.items))
  }
  const rest = { ...config, sections: config.sections.filter((section) => section !== CUSTOM_SECTION) }
  return source.fetchConfig(rest as TConfig, use)
}

/** The most items of a list a drawing is given. */
export const MAX_DRAWN_ITEMS = 10

/** Every variable, every field of every list and as many items as are drawn: for the person's data in the editor. */
export const EVERYTHING: DrawingUse = {
  names: { has: () => true },
  fields: () => ({ has: () => true }),
  items: () => MAX_DRAWN_ITEMS,
}

/**
 * How many items fetchData should bring for a list: what the drawing draws, or the limit of the
 * card's own section of that list when the card shows it (`ownLimit`) and it is larger.
 */
export function itemsToFetch(drawnItems: number, ownLimit?: number): number {
  return Math.max(Math.min(drawnItems, MAX_DRAWN_ITEMS), ownLimit ?? 0)
}

/** The drawing as it goes into the card. */
export interface DrawnSection extends CustomDrawing {
  /** Space above and below it. */
  gap: number
  /** What the section takes in the card. */
  sectionHeight: number
}

const drawn = new WeakMap<object, { key: string; drawing: DrawnSection }>()

/**
 * The drawing of this card, drawn once per data object (render and calculateHeight both ask for
 * it), or once per `previewValues`.
 */
export function customDrawing<TConfig extends object, TData>(
  plugin: string,
  source: CustomSource<TConfig, TData>,
  config: TConfig & { size?: unknown },
  data: TData
): DrawnSection {
  const size = sizeOf(config)
  const { text, fields } = chosenDrawing(config as CustomOptions, source.designs, size)
  const { previewImages, drawingGap: gap, previewValues } = config as CardConfig
  const remoteImages = previewImages === true
  const space = typeof gap === "number" ? gap : 0
  const given =
    previewValues !== null && typeof previewValues === "object" ? (previewValues as DrawingValues) : undefined
  const memo: object | undefined = given ?? (data !== null && typeof data === "object" ? (data as object) : undefined)
  const key = JSON.stringify([plugin, size, remoteImages, space, fields, text])
  const known = memo && drawn.get(memo)
  if (known && known.key === key) return known.drawing
  const custom = drawCustom({
    text,
    fields,
    values: given ?? source.values(config, data),
    scope: `c_${plugin}`,
    width: size === "full" ? 830 : 415,
    remoteImages,
  })
  const drawing = { ...custom, gap: space, sectionHeight: custom.height + 2 * space }
  if (memo) drawn.set(memo, { key, drawing })
  return drawing
}
