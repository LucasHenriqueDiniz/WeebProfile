"use client"

import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react"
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
  type RemovedPart,
  setFieldValue,
} from "@weeb/weeb-plugins/custom"
import { useTranslations } from "@/i18n/use-translations"
import { aiRequest } from "@/lib/custom/ai-request"
import { drawingProblem } from "@/lib/custom/drawing-problem"
import { tryDrawing, type TriedDrawing } from "@/lib/custom/try-drawing"
import { drawingVariables, isPicture, unwritten } from "@/lib/custom/variables"
import { AskAi } from "./AskAi"
import { DesignGallery, type Tile } from "./DesignGallery"
import { DrawingCode, type GoTo } from "./DrawingCode"
import { DrawingFields, withField } from "./DrawingFields"
import type { Draft } from "./drafts"
import { useDrawingDraft } from "./useDrawingDraft"
import { WhoseData, type ValuesStatus } from "./WhoseData"

export interface PanelDesign {
  id: string
  /** In the reader's language. */
  name: string
  /** 415 wide: what the gallery shows. */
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
  status: ValuesStatus
  problem?: ReactNode
  onFillAccount?: () => void
  onRetry: () => void
  options: CustomOptions
  onChange: (options: CustomOptions) => void
  /** The idea asked to the AI when none is typed. */
  idea: string
  /** Of the drawings. */
  width: number
  /** `drawCustom`'s: "c_github". */
  scope: string
  /** The card's theme colors, the same object while they do not change. */
  theme: Record<string, string>
  /** The language of the reader, in English. */
  language: string
}

interface Snapshot {
  options: CustomOptions
  draft: Draft | null
}

const fieldsOf = (options: CustomOptions): FieldValues => (options.custom_fields ?? {}) as FieldValues

/** The drawings of one place of the card: pick one, adjust it, ask for one or write it. */
export function CustomPanel({
  pluginName,
  designs,
  items,
  sample,
  values,
  pictureValues,
  status,
  problem,
  onFillAccount,
  onRetry,
  options,
  onChange,
  idea,
  width,
  scope,
  theme,
  language,
}: CustomPanelProps) {
  const t = useTranslations("wizard.custom")
  const askId = useId()
  // What the card holds now, before the props come back with it
  const latest = useRef(options)
  latest.current = options
  const change = (next: CustomOptions) => {
    latest.current = next
    onChange(next)
  }

  const [asking, setAsking] = useState(false)
  const [asked, setAsked] = useState(false)
  const [code, setCode] = useState(false)
  const [goTo, setGoTo] = useState<GoTo>()
  const [removed, setRemoved] = useState<RemovedPart[]>([])
  const [yoursNow, setYoursNow] = useState(false)
  const [before, setBefore] = useState<Snapshot>()
  const [focusOwn, setFocusOwn] = useState(0)
  /** What was set in each drawing, for coming back to it. */
  const kept = useRef<Record<string, FieldValues>>({})
  const ownTile = useRef<HTMLButtonElement>(null)

  const own = options.custom_svg?.trim() ? options.custom_svg : undefined
  const wanted = options.custom_design
  const chosen = wanted === "own" && own ? "own" : wanted && wanted !== "own" ? wanted : designs[0]!.id
  const design = designs.find((each) => each.id === chosen)
  const source = chosen === "own" ? own : design?.code
  const fields = fieldsOf(options)

  const forget = () => {
    setBefore(undefined)
    setYoursNow(false)
    setRemoved([])
  }

  const tried = (text: string) => tryDrawing(text, { values, scope, width: 415 })

  const editor = useDrawingDraft(
    scope,
    () => latest.current.custom_svg,
    (text) => {
      const { text: checked, removed } = tried(text)
      if (checked !== latest.current.custom_svg || latest.current.custom_design !== "own") {
        change({ custom_design: "own", custom_svg: checked, custom_fields: {} })
        setBefore(undefined)
        setYoursNow(false)
      }
      setRemoved(removed)
    }
  )
  const { draft } = editor

  const pick = (id: string) => {
    editor.flush()
    const now = latest.current
    const current = now.custom_design === "own" && now.custom_svg?.trim() ? "own" : chosen
    if (id === current) return
    kept.current[current] = fieldsOf(now)
    // The card has one place for settings, and the design takes it: the person's drawing keeps its own in its text
    const mine = current === "own" ? bakeFields(now.custom_svg!, fieldsOf(now)) : now.custom_svg
    if (current === "own") kept.current.own = {}
    change({ custom_design: id, custom_svg: mine, custom_fields: kept.current[id] ?? {} })
    // Kept again, over the text as it is now
    editor.set(editor.current.current?.error ? editor.current.current : null)
    forget()
  }

  /** The person's drawing becomes another one: a pasted answer or a copy of a design. */
  const replace = ({ text, removed }: TriedDrawing) => {
    editor.flush()
    const now = latest.current
    const snapshot: Snapshot = {
      options: {
        custom_design: now.custom_design,
        custom_svg: now.custom_svg,
        custom_fields: now.custom_fields,
      },
      draft: editor.current.current?.error ? editor.current.current : null,
    }
    kept.current[chosen] = fieldsOf(now)
    delete kept.current.own
    change({ custom_design: "own", custom_svg: text, custom_fields: {} })
    editor.set(null)
    setRemoved(removed)
    setYoursNow(true)
    return snapshot
  }

  const fromAi = (drawing: TriedDrawing) => {
    setBefore(replace(drawing))
    setAsking(false)
    setFocusOwn((count) => count + 1)
  }

  const copy = () => {
    if (!design) return
    const had = !!latest.current.custom_svg?.trim()
    const snapshot = replace(tried(bakeFields(design.code, fieldsOf(latest.current))))
    setBefore(had ? snapshot : undefined)
  }

  const undo = () => {
    if (!before) return
    change(before.options)
    editor.set(before.draft)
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
  const setField = (field: DrawingField, value: string | number) => {
    editor.flush()
    const given = fieldsOf(latest.current)
    const next = field.type === "data" ? withCaption(given, field, value) : withField(given, field, value)
    // Code with a mistake is not stored: the setting goes into it too, or fixing it would lose the setting
    const typed = editor.current.current
    if (typed?.error && chosen === "own") {
      const text = shownFields.reduce((written, { name, value: declared }) => {
        const now = next[name] ?? declared
        return now === (given[name] ?? declared) ? written : setFieldValue(written, name, String(now))
      }, typed.text)
      editor.set({ ...typed, text })
    } else if (typed) editor.set(null)
    setFields(next)
  }
  const original = () => {
    editor.flush()
    if (!editor.current.current?.error) editor.set(null)
    setFields({})
  }

  const drawn = useMemo((): { read?: { missing: string[]; reads: ReadonlySet<string> }; error?: unknown } => {
    try {
      if (source === undefined) throw new DrawingError("unknown_design", { detail: chosen })
      const { missing } = drawCustom({ text: source, fields, values, scope, width: 415 })
      return { read: { missing, reads: drawingUse(source, fields, items).names } }
    } catch (error) {
      return { error }
    }
  }, [source, chosen, fields, values, scope, items])

  const variables = useMemo(() => drawingVariables(values, sample, items), [values, sample, items])
  const choices = useMemo(
    () =>
      variables.single
        .filter((variable) => !variable.picture && !isPicture(values[variable.name]))
        .map(({ name, today }) => ({ value: `@${name}`, label: `${nameOf(name)}: ${today ?? t("adjust.empty")}` })),
    // `t` is another function on every render; the language is what changes its words
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [variables, values, language]
  )

  const shownFields = useMemo(() => (source === undefined ? [] : drawingFields(source)), [source])
  const labelOf = (field: DrawingField) =>
    chosen === "own" ? field.label : t(`designs.${chosen}.${field.name}`, { defaultValue: field.label })

  const tiles: Tile[] = designs.map(({ id, name, picture }) => ({
    id,
    name,
    text: picture,
    fields: (id === chosen ? fields : kept.current[id]) ?? NO_FIELDS,
  }))
  if (own) {
    tiles.push({
      id: "own",
      name: t("gallery.yours"),
      text: own,
      fields: (chosen === "own" ? fields : kept.current.own) ?? NO_FIELDS,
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
  const unmatched = drawn.read && unwritten(drawn.read, { sample, values, items }, status === "ready" && !onFillAccount)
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
      <WhoseData status={status} problem={problem} onFillAccount={onFillAccount} onRetry={onRetry} />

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
            memory={scope}
            example={idea}
            request={(text) => aiRequest({ plugin: pluginName, values, items, idea: text, width, language })}
            tryIt={tried}
            onDrawing={fromAi}
          />
        )}
      </section>

      <DrawingFields
        fields={shownFields}
        given={fields}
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
    </div>
  )
}

const NO_FIELDS: FieldValues = {}

const LINK_BUTTON =
  "inline-flex min-h-11 items-center rounded-xl px-3 text-[14px] font-bold text-link underline decoration-2 underline-offset-4 hover:bg-accent"
