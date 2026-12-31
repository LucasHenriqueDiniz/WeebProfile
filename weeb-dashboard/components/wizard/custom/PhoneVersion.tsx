"use client"

import { useId, useMemo, useState } from "react"
import { Smartphone, Trash2 } from "lucide-react"
import { drawCustom, type DrawingValues, type FieldValues } from "@weeb/weeb-plugins/custom"
import { BUTTON_SECONDARY_SM } from "@/components/landing/sticker"
import { useTranslations } from "@/i18n/use-translations"
import { phoneRequest, withoutPictures } from "@/lib/custom/ai-request"
import { drawingProblem } from "@/lib/custom/drawing-problem"
import { tryDrawing, type TriedDrawing } from "@/lib/custom/try-drawing"
import { CopyRequest } from "./CopyRequest"
import { PasteStep, Step } from "./PasteDrawing"
import { useDrawingFonts, useDrawingPicture } from "./useDrawingPicture"

/** The column a phone shows a README in. */
const PHONE = 308
/** A drawing this wide is still read there. */
const READS_ON_A_PHONE = 320

interface PhoneVersionProps {
  /** The person's drawing. */
  own: string
  /** It with today's settings written in: what is sent to the AI. */
  text: string
  narrow?: string
  fields: FieldValues
  values: DrawingValues
  pictureValues: DrawingValues
  theme: Record<string, string>
  scope: string
  /** Under this an answer with a mistake is kept. */
  memory: string
  /** Stores the phone version; none takes it out. */
  onNarrow: (narrow: string | undefined) => void
  onRemoved: (drawing: TriedDrawing) => void
}

/** The second drawing, narrower, that a phone shows in place of the person's. */
export function PhoneVersion(props: PhoneVersionProps) {
  const { own, narrow, fields, values, scope } = props
  const t = useTranslations("wizard.custom")
  const id = useId()
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  /** The version just taken out, and of which drawing. */
  const [taken, setTaken] = useState<{ own: string; narrow: string }>()
  const undo = !narrow && taken?.own === own ? taken.narrow : undefined

  const width = useMemo(() => {
    try {
      return drawCustom({ text: own, fields, values, scope }).width
    } catch {
      return 0
    }
  }, [own, fields, values, scope])
  /** What keeps the phone version from being drawn with today's settings: the card goes without it. */
  const mistake = useMemo((): unknown => {
    if (!narrow) return undefined
    try {
      drawCustom({ text: narrow, fields, values, scope })
      return undefined
    } catch (error) {
      return error
    }
  }, [narrow, fields, values, scope])

  if (!narrow && undo === undefined && width <= READS_ON_A_PHONE) return null

  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setOpen((was) => !was)
          setOpened(true)
        }}
        className={BUTTON_SECONDARY_SM}
      >
        <Smartphone aria-hidden className="h-4 w-4" />
        {open ? t("phone.hide") : t("phone.show")}
      </button>
      <p
        role="status"
        className={mistake ? "break-words text-[14px] font-bold leading-snug text-destructive" : "sr-only"}
      >
        {mistake ? `${t("phone.broken")} ${drawingProblem(mistake, t).text}` : ""}
      </p>
      {/* Closed, it still holds what was pasted */}
      <div id={id} hidden={!open}>
        {opened && (
          <div className="space-y-3">
            {!mistake && <Shown {...props} />}
            <div className={undo === undefined ? "sr-only" : "flex flex-wrap items-center gap-x-3 gap-y-1"}>
              <p role="status" className="text-[14px] leading-snug">
                {undo === undefined ? "" : t("phone.removed")}
              </p>
              {undo !== undefined && (
                <button
                  type="button"
                  onClick={() => {
                    setTaken(undefined)
                    props.onNarrow(undo)
                  }}
                  className={BUTTON_SECONDARY_SM}
                >
                  {t("status.undo")}
                </button>
              )}
            </div>
            {narrow ? (
              <button
                type="button"
                onClick={() => {
                  setTaken({ own, narrow })
                  props.onNarrow(undefined)
                }}
                className={BUTTON_SECONDARY_SM}
              >
                <Trash2 aria-hidden className="h-4 w-4" />
                {t("phone.remove")}
              </button>
            ) : (
              <Ask {...props} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function Shown({ own, narrow, fields, pictureValues, theme, scope }: PhoneVersionProps) {
  const t = useTranslations("wizard.custom.phone")
  const fonts = useDrawingFonts()
  const { src } = useDrawingPicture({
    text: narrow ?? own,
    fields,
    values: pictureValues,
    theme,
    scope: `${scope}_phone`,
    fonts,
  })

  return (
    <figure className="space-y-1.5">
      <div className="w-[308px] max-w-full overflow-hidden rounded-2xl border-2 border-border bg-paper box-content">
        {src && <img src={src} alt="" draggable={false} className="mx-auto block h-auto max-w-full" />}
      </div>
      <figcaption className="text-[13px] leading-snug text-muted-foreground">
        {narrow ? t("yours") : t("today")}
      </figcaption>
    </figure>
  )
}

function Ask({ text, fields, values, scope, memory, onNarrow, onRemoved }: PhoneVersionProps) {
  const t = useTranslations("wizard.custom.phone")
  const sent = useMemo(() => withoutPictures(text), [text])

  return (
    <div className="space-y-4 rounded-2xl border-2 border-dashed border-foreground p-3.5 md:p-4">
      <p className="text-[14px] leading-snug">{t("why")}</p>
      <ol className="space-y-4">
        <Step number={1}>
          <CopyRequest label={t("copy")} text={() => phoneRequest(sent.text)} note={t("copyNote")} />
        </Step>
        <PasteStep
          number={2}
          memory={memory}
          tryIt={(answer) => tryDrawing(sent.restore(answer), { values, fields, scope, width: PHONE })}
          onDrawing={(drawing) => {
            onNarrow(drawing.text)
            onRemoved(drawing)
          }}
        />
      </ol>
    </div>
  )
}
