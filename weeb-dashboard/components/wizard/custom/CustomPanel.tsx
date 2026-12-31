"use client"

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react"
import {
  bakeFields,
  type CustomOptions,
  drawCustom,
  DrawingError,
  type DrawingField,
  drawingFields,
  drawingUse,
  type DrawingValues,
  type FieldValues,
  type ListFields,
  pictureFields,
  type RemovedPart,
  setFieldValue,
} from "@weeb/weeb-plugins/custom"
import { useTranslation } from "react-i18next"
import { useTranslations } from "@/i18n/use-translations"
import { drawingProblem } from "@/lib/custom/drawing-problem"
import { tryDrawing, type TriedDrawing } from "@/lib/custom/try-drawing"
import { drawingVariables, isColor, type OwnSetting, ownSetting, unwritten } from "@/lib/custom/variables"
import { AskAi } from "./AskAi"
import { DesignGallery, type Tile } from "./DesignGallery"
import { DrawingCode, type GoTo } from "./DrawingCode"
import { DrawingFields, withField } from "./DrawingFields"
import { type Draft, keepSettings, phoneKey, reopen } from "./drafts"
import { PhoneVersion } from "./PhoneVersion"
import { useDrawingDraft } from "./useDrawingDraft"

export interface PanelDesign {
  id: string
  /** In the reader's language. */
  name: string
  /** What the gallery shows. */
  picture: string
  /** What the card draws, for reading the code and for copying. */
  code: string
}

export interface CustomPanelProps {
  /** As the person reads it: "MyAnimeList". */
  pluginName: string
  designs: readonly PanelDesign[]
  /** The fields of each of the plugin's lists. */
  items: ListFields
  /** The sample's values: every name a drawing can write. */
  sample: DrawingValues
  /** What the card draws with: the person's, or the sample's until theirs arrive. */
  values: DrawingValues
  /** The same with the pictures embedded, for the gallery: an `<img>` loads none from outside. */
  pictureValues: DrawingValues
  /** `values` are the person's, so an empty one is worth saying. */
  real: boolean
  /** The person's are on their way: nothing that names them is copied yet. */
  loading?: boolean
  /** Shown on top. */
  notice?: ReactNode
  options: CustomOptions
  onChange: (options: CustomOptions) => void
  /** The idea asked to the AI when none is typed. */
  idea: string
  /** What is copied for an AI, from the idea. */
  request: (idea: string) => string
  /** Of the drawings; none: each one's own. */
  width?: number
  /** `drawCustom`'s: "c_github". */
  scope: string
  /** Under this what no card stores is kept: the idea, a code with a mistake. */
  memory: string
  /** A version for phones is worth offering here. */
  phone?: boolean
  /** The card's theme colors, the same object while they do not change. */
  theme: Record<string, string>
}

interface Snapshot {
  options: CustomOptions
  draft: Draft | null
}

const fieldsOf = (options: CustomOptions): FieldValues => (options.custom_fields ?? {}) as FieldValues
const ownFieldsOf = (options: CustomOptions): FieldValues => (options.custom_own_fields ?? {}) as FieldValues
/** Whether the drawing has this setting, starting as the same variable. */
const declares = (text: string | undefined, field: DrawingField): boolean =>
  drawingFields(text ?? "").some(({ name, value }) => name === field.name && value === field.value)
/** Nothing set leaves the key out. */
const stored = (fields: FieldValues): FieldValues | undefined => (Object.keys(fields).length ? fields : undefined)

/** The drawings of one place of the card: pick one, adjust it, ask for one or write it. */
export function CustomPanel({
  pluginName,
  designs,
  items,
  sample,
  values,
  pictureValues,
  real,
  loading,
  notice,
  options,
  onChange,
  idea,
  request,
  width,
  scope,
  memory,
  phone,
  theme,
}: CustomPanelProps) {
  const t = useTranslations("wizard.custom")
  const { language } = useTranslation().i18n
  const askId = useId()
  // What the card holds now, before the props come back with it
  const latest = useRef(options)
  latest.current = options
  /** What was set in each design, for coming back to it. */
  const [keptBefore] = useState(() => reopen(memory, options))
  const kept = useRef(keptBefore)
  const change = (next: CustomOptions) => {
    latest.current = { ...latest.current, ...next }
    keepSettings(memory, latest.current, kept.current)
    onChange(next)
  }
  const keep = (id: string, given: FieldValues) => {
    kept.current = { ...kept.current, [id]: given }
    keepSettings(memory, latest.current, kept.current)
  }

  const [asking, setAsking] = useState(false)
  const [asked, setAsked] = useState(false)
  const [code, setCode] = useState(false)
  const [goTo, setGoTo] = useState<GoTo>()
  const [removed, setRemoved] = useState<RemovedPart[]>([])
  const [yoursNow, setYoursNow] = useState(false)
  const [before, setBefore] = useState<Snapshot>()
  const [focusOwn, setFocusOwn] = useState(0)
  const ownTile = useRef<HTMLButtonElement>(null)

  const own = options.custom_svg?.trim() ? options.custom_svg : undefined
  const chosenOf = ({ custom_design: wanted, custom_svg }: CustomOptions) =>
    wanted === "own" && custom_svg?.trim() ? "own" : wanted && wanted !== "own" ? wanted : designs[0]!.id
  const chosen = chosenOf(options)
  const design = designs.find((each) => each.id === chosen)
  const source = chosen === "own" ? own : design?.code
  const fields = fieldsOf(options)

  const forget = () => {
    setBefore(undefined)
    setYoursNow(false)
    setRemoved([])
  }

  const tried = (text: string) => tryDrawing(text, { values, scope, width })
  /** The settings written into the phone version too, which is stored beside the drawing. */
  const narrowWith = (given: FieldValues) => {
    const narrow = latest.current.custom_svg_narrow
    return narrow?.trim() ? bakeFields(narrow, given) : narrow
  }

  const editor = useDrawingDraft(
    memory,
    () => latest.current.custom_svg,
    (text) => {
      const { text: checked, removed } = tried(text)
      if (checked !== latest.current.custom_svg || latest.current.custom_design !== "own") {
        const given = fieldsOf(latest.current)
        change({
          custom_design: "own",
          custom_svg: checked,
          custom_svg_narrow: narrowWith(given),
          // Only the uploaded pictures are not in the text
          custom_fields: pictureFields(checked, given),
        })
        setBefore(undefined)
        setYoursNow(false)
      }
      setRemoved(removed)
    }
  )
  const { draft } = editor

  /** The settings of a drawing that take a color or a picture of the person's. */
  const ownSettings = (text: string | undefined): Array<[DrawingField, OwnSetting]> =>
    drawingFields(text ?? "").flatMap((field) => {
      const setting = ownSetting(field, values, sample)
      return setting ? [[field, setting]] : []
    })

  /**
   * The settings a drawing gets in place of another one: its own, with the colors and pictures of
   * the one being left, which are the card's and not the design's.
   */
  const settingsFor = (text: string | undefined, own: FieldValues, left: string | undefined, given: FieldValues) => {
    const next = { ...own }
    const leaving = ownSettings(left)
    for (const [field, { variable }] of ownSettings(text)) {
      const same = leaving.filter(([, setting]) => setting.variable === variable)
      if (!same.length) continue
      const set = same.find(([each]) => Object.hasOwn(given, each.name))
      if (set) next[field.name] = given[set[0].name]!
      else delete next[field.name]
    }
    return next
  }

  const textOf = (id: string, mine: string | undefined) =>
    id === "own" ? mine : designs.find((each) => each.id === id)?.code
  const keptOf = (id: string) => (id === "own" ? ownFieldsOf(latest.current) : (kept.current[id] ?? {}))
  /** What the card shows now, which a late upload or a pasted answer may not have been rendered with. */
  const shown = () => chosenOf(latest.current)

  const pick = (id: string) => {
    editor.flush()
    const now = latest.current
    const current = shown()
    if (id === current) return
    const given = fieldsOf(now)
    const next = settingsFor(textOf(id, now.custom_svg), keptOf(id), textOf(current, now.custom_svg), given)
    // The person's drawing outlives the panel, so its settings are stored; a design's are only remembered
    const leaving = current === "own"
    if (!leaving) keep(current, given)
    change({
      custom_design: id,
      custom_fields: next,
      custom_own_fields: leaving ? stored(given) : id === "own" ? undefined : now.custom_own_fields,
    })
    // Kept again, over the text as it is now
    editor.set(editor.current.current?.error ? editor.current.current : null)
    forget()
  }

  /** The person's drawing becomes another one: a pasted answer or a copy of a design. */
  const replace = ({ text, removed }: TriedDrawing, settings: FieldValues) => {
    editor.flush()
    const now = latest.current
    const snapshot: Snapshot = {
      options: {
        custom_design: now.custom_design,
        custom_svg: now.custom_svg,
        custom_svg_narrow: now.custom_svg_narrow,
        custom_fields: now.custom_fields,
        custom_own_fields: now.custom_own_fields,
      },
      draft: editor.current.current?.error ? editor.current.current : null,
    }
    const current = shown()
    if (current !== "own") keep(current, fieldsOf(now))
    // The phone version and the settings kept apart were of the drawing that goes
    change({
      custom_design: "own",
      custom_svg: text,
      custom_svg_narrow: undefined,
      custom_fields: settings,
      custom_own_fields: undefined,
    })
    editor.set(null)
    setRemoved(removed)
    setYoursNow(true)
    return snapshot
  }

  const fromAi = (drawing: TriedDrawing) => {
    editor.flush()
    const now = latest.current
    const settings = settingsFor(drawing.text, {}, textOf(shown(), now.custom_svg), fieldsOf(now))
    setBefore(replace(drawing, settings))
    setAsking(false)
    setFocusOwn((count) => count + 1)
  }

  const copy = () => {
    if (!design) return
    const given = fieldsOf(latest.current)
    setBefore(replace(tried(bakeFields(design.code, given)), pictureFields(design.code, given)))
  }

  const undo = () => {
    if (!before) return
    change(before.options)
    editor.set(before.draft)
    forget()
  }

  const setNarrow = (narrow: string | undefined) => {
    change({
      custom_design: latest.current.custom_design,
      custom_svg: latest.current.custom_svg,
      custom_svg_narrow: narrow,
      custom_fields: latest.current.custom_fields,
    })
    forget()
  }

  useEffect(() => {
    if (focusOwn) ownTile.current?.focus()
  }, [focusOwn])

  const setFields = (next: FieldValues) => {
    change({ custom_design: latest.current.custom_design, custom_svg: latest.current.custom_svg, custom_fields: next })
    forget()
  }
  const nameOf = (variable: string) => t(`names.${variable}`, { defaultValue: variable })
  /** A text that only says which variable is shown ("contributions") goes along when another one is chosen. */
  const withCaption = (given: FieldValues, field: DrawingField, value: string | number): FieldValues => {
    const saying = (variable: string) => [variable.replace(/_/g, " "), nameOf(variable).toLowerCase()]
    const before = saying(String(given[field.name] ?? field.value).slice(1))
    const after = saying(String(value).slice(1))
    return shownFields.reduce(
      (next, each) => {
        const at = each.type === "text" ? before.indexOf(String(given[each.name] ?? each.value)) : -1
        return at < 0 ? next : withField(next, each, after[at]!)
      },
      withField(given, field, value)
    )
  }
  /** `chosen` is the drawing the setting was rendered for: an upload may end after another was picked. */
  const setField = (field: DrawingField, value: string | number) => {
    editor.flush()
    if (shown() !== chosen) {
      const next = withField(keptOf(chosen), field, value)
      if (chosen === "own") change({ custom_own_fields: stored(next) })
      else keep(chosen, next)
      return
    }
    if (chosen === "own" && String(value).startsWith("data:") && !declares(latest.current.custom_svg, field)) {
      // The person's drawing gave place to another meanwhile: the picture goes where undo finds it
      setBefore((last) => {
        if (!last || !declares(last.options.custom_svg, field)) return last
        const key = chosenOf(last.options) === "own" ? "custom_fields" : "custom_own_fields"
        const next = withField((last.options[key] ?? {}) as FieldValues, field, value)
        return { ...last, options: { ...last.options, [key]: next } }
      })
      return
    }
    const given = fieldsOf(latest.current)
    // Only a choice of which variable to show has a text that says it
    const choosing =
      field.type === "data" && [value, given[field.name] ?? field.value].every((each) => String(each).startsWith("@"))
    const next = choosing ? withCaption(given, field, value) : withField(given, field, value)
    // Code with a mistake is not stored: the setting goes into it too, or fixing it would lose the setting
    const typed = editor.current.current
    if (typed?.error && chosen === "own") {
      const text = shownFields.reduce((written, { name, value: declared }) => {
        const now = next[name] ?? declared
        const before = given[name] ?? declared
        // An uploaded picture never goes into the text
        const uploaded = [now, before].some((each) => String(each).startsWith("data:"))
        return now === before || uploaded ? written : setFieldValue(written, name, String(now))
      }, typed.text)
      editor.set({ ...typed, text })
    } else if (typed && !typed.error) editor.set(null)
    setFields(next)
  }
  const original = () => {
    editor.flush()
    if (!editor.current.current?.error) editor.set(null)
    setFields({})
  }

  const drawn = useMemo((): {
    read?: { missing: string[]; reads: ReadonlySet<string>; declared: ReadonlySet<string> }
    error?: unknown
  } => {
    try {
      if (source === undefined) throw new DrawingError("unknown_design", { detail: chosen })
      const { missing } = drawCustom({ text: source, fields, values, scope, width })
      const reads = drawingUse(source, fields, items).names
      return { read: { missing, reads, declared: drawingUse(source, {}, items).names } }
    } catch (error) {
      return { error }
    }
  }, [source, chosen, fields, values, scope, items, width])

  const variables = useMemo(() => drawingVariables(values, sample, items), [values, sample, items])
  const choices = useMemo(
    () =>
      variables.single
        .filter(({ name, picture }) => !picture && !isColor(values[name] ?? sample[name]))
        .map(({ name, today }) => ({ value: `@${name}`, label: `${nameOf(name)}: ${today ?? t("adjust.empty")}` })),
    // `t` is another function on every render; the language is what changes its words
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [variables, values, language]
  )

  const shownFields = useMemo(() => (source === undefined ? [] : drawingFields(source)), [source])
  const labelOf = (field: DrawingField) =>
    chosen === "own" ? field.label : t(`designs.${chosen}.${field.name}`, { defaultValue: field.label })

  const shownOwn = Object.fromEntries(ownSettings(source).map(([field, setting]) => [field.name, setting]))
  /** Each picture of the gallery shows what picking it would give. */
  const tileFields = (id: string, text: string | undefined) =>
    id === chosen ? fields : settingsFor(text, keptOf(id), source, fields)

  const tiles: Tile[] = designs.map(({ id, name, picture, code }) => ({
    id,
    name,
    text: picture,
    fields: tileFields(id, code),
  }))
  if (own) {
    tiles.push({
      id: "own",
      name: t("gallery.yours"),
      text: own,
      fields: tileFields("own", own),
    })
  }

  const readOnly = chosen !== "own"
  const codeText = useMemo(() => (source === undefined ? "" : bakeFields(source, fields)), [source, fields])
  const typed = readOnly ? undefined : draft
  /** The mistake of the code being typed is said beside it; with the code closed, up here. */
  const mistakeInCode = !!typed?.error && code

  const goToLine = (line: number) => {
    setCode(true)
    setGoTo({ line, at: Date.now() })
  }

  const unsaved = typed?.error && !code ? drawingProblem(typed.error, t) : undefined
  const broken = drawn.error ? drawingProblem(drawn.error, t) : undefined
  const unmatched = drawn.read && unwritten(drawn.read, { sample, values, items }, real)
  const parts = removed.map((part) => part.name)

  const said = unsaved
    ? `${unsaved.text} ${t("status.kept")}`
    : broken && !mistakeInCode
      ? broken.text
      : parts.length
        ? t("status.removed", { parts: parts.slice(0, 3).join(", ") + (parts.length > 3 ? "…" : "") })
        : unmatched
          ? t(`status.${unmatched.kind}`, { name: `{{${unmatched.name}}}`, plugin: pluginName })
          : yoursNow
            ? t("status.yoursNow")
            : ""

  return (
    <div className="space-y-6">
      {notice}

      <section aria-labelledby={`${askId}-gallery`} className="space-y-3">
        <h3 id={`${askId}-gallery`} className="text-[15px] font-extrabold">
          {t("gallery.title")}
        </h3>
        <DesignGallery
          tiles={tiles}
          chosen={chosen}
          onPick={pick}
          asking={asking}
          onAsk={() => {
            setAsking((open) => !open)
            setAsked(true)
          }}
          askId={askId}
          ownRef={ownTile}
          values={pictureValues}
          theme={theme}
          scope={scope}
          width={width}
        />
        {/* Always mounted: a live region is read when it changes, not when it appears. */}
        <div className={said || before ? "flex flex-wrap items-center gap-x-3 gap-y-1" : "sr-only"}>
          <p role="status" className="min-w-0 flex-1 basis-56 break-words text-[14px] leading-snug">
            {said}
          </p>
          {unsaved?.line !== undefined && (
            <button type="button" onClick={() => goToLine(unsaved.line!)} className={LINK_BUTTON}>
              {t("code.goToLine", { line: unsaved.line })}
            </button>
          )}
          {before && (
            <button type="button" onClick={undo} className={LINK_BUTTON}>
              {t("status.undo")}
            </button>
          )}
        </div>
        {asked && (
          <AskAi
            id={askId}
            hidden={!asking}
            memory={memory}
            example={idea}
            request={request}
            waiting={loading || !Object.keys(values).length}
            tryIt={tried}
            onDrawing={fromAi}
          />
        )}
      </section>

      <DrawingFields
        fields={shownFields}
        given={fields}
        own={shownOwn}
        labelOf={labelOf}
        choices={choices}
        onSet={setField}
        onOriginal={original}
      />

      <DrawingCode
        open={code}
        onToggle={() => {
          editor.flush()
          setCode((open) => !open)
          setGoTo(undefined)
        }}
        text={typed?.text ?? codeText}
        copy={readOnly ? { replaces: !!own, onCopy: copy } : undefined}
        onType={editor.type}
        onLeave={editor.leave}
        problem={typed?.error ? drawingProblem(typed.error, t) : undefined}
        goTo={goTo}
        onGoToLine={goToLine}
        variables={variables}
      />

      {phone && chosen === "own" && own && (
        <PhoneVersion
          own={own}
          text={codeText}
          narrow={options.custom_svg_narrow?.trim() ? options.custom_svg_narrow : undefined}
          fields={fields}
          values={values}
          pictureValues={pictureValues}
          theme={theme}
          scope={scope}
          memory={phoneKey(memory)}
          onNarrow={setNarrow}
          onRemoved={({ removed }) => setRemoved(removed)}
        />
      )}
    </div>
  )
}

const LINK_BUTTON =
  "inline-flex min-h-11 items-center rounded-xl px-3 text-[14px] font-bold text-link underline decoration-2 underline-offset-4 hover:bg-accent"
