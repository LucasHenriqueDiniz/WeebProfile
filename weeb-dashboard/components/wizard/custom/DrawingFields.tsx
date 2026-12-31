"use client"

import { useId, useRef } from "react"
import { ImageOff, RotateCcw } from "lucide-react"
import { type DrawingField, type FieldValues, MAX_ITEM_IMAGE_BYTES, validImageDataUri } from "@weeb/weeb-plugins/custom"
import { Input } from "@/components/ui/input"
import { NumberInput } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTranslations } from "@/i18n/use-translations"
import { isColor, type OwnSetting } from "@/lib/custom/variables"
import { PICTURE_TYPES } from "@/lib/utils/picture"
import { usePictureUpload } from "../usePictureUpload"

export interface DataChoice {
  /** "@followers". */
  value: string
  label: string
}

/** What the person set, in the card: the declared value is not stored. */
export function withField(given: FieldValues, field: DrawingField, value: string | number): FieldValues {
  const { [field.name]: _before, ...rest } = given
  const same =
    field.type === "number"
      ? Number(value) === Number(field.value)
      : field.type === "color"
        ? String(value).toLowerCase() === field.value.toLowerCase()
        : value === field.value
  return same ? rest : { ...rest, [field.name]: value }
}

/** A color as `<input type="color">` takes it, and the transparency it cannot hold. */
function inSix(color: string): [string, string] {
  const hex = color.slice(1)
  const long = hex.length < 6 ? [...hex].map((digit) => digit + digit).join("") : hex
  return [`#${long.slice(0, 6).toLowerCase()}`, long.slice(6)]
}

/** An uploaded picture's longest side: a drawing's card is 830 wide at most. */
const PICTURE_SIDE = 640
/** A small one is drawn as an icon or a face. */
const FACE_SIDE = 256

const TILE = "flex h-full min-h-12 items-center rounded-xl border-2 border-border bg-card hover:border-foreground"
const TILE_CONTROL = "flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 self-stretch py-1.5 pl-2 pr-2.5 text-left"
const TILE_NAME = "min-w-0 break-words text-[14px] font-bold leading-tight"

/** The settings a drawing declares: its colors and pictures first, then the rest, one per line. */
export function DrawingFields({
  fields,
  given,
  own,
  labelOf,
  choices,
  onSet,
  onOriginal,
}: {
  fields: DrawingField[]
  given: FieldValues
  /** The ones that take a color or a picture of the person's, by name. */
  own: Readonly<Record<string, OwnSetting>>
  labelOf: (field: DrawingField) => string
  choices: DataChoice[]
  onSet: (field: DrawingField, value: string | number) => void
  onOriginal: () => void
}) {
  const t = useTranslations("wizard.custom.adjust")
  const id = useId()
  const upload = usePictureUpload()
  const files = useRef<Record<string, HTMLInputElement | null>>({})
  if (!fields.length) return null

  const tiled = (field: DrawingField) => field.type === "color" || Object.hasOwn(own, field.name)
  const tiles = fields.filter(tiled)
  const others = fields.filter((field) => !tiled(field))
  const changed = fields.some((field) => Object.hasOwn(given, field.name))
  const valueOf = (field: DrawingField) => given[field.name] ?? field.value

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-3">
      <div className="-mb-1 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
        <h3 id={`${id}-title`} className="text-[15px] font-extrabold">
          {t("title")}
        </h3>
        {changed && (
          <button
            type="button"
            onClick={onOriginal}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-[14px] font-bold text-link hover:bg-accent"
          >
            <RotateCcw aria-hidden className="h-4 w-4" />
            {t("original")}
          </button>
        )}
      </div>

      {tiles.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
          {tiles.map((field) => {
            const control = `${id}-field-${field.name}`
            const setting = Object.hasOwn(own, field.name) ? own[field.name] : undefined
            const changed = Object.hasOwn(given, field.name)
            let face
            if (setting?.kind === "picture") {
              const picture = changed
                ? validImageDataUri(given[field.name], MAX_ITEM_IMAGE_BYTES)
                : (setting.today ?? null)
              face = (
                <>
                  <button
                    id={control}
                    type="button"
                    disabled={upload.busy}
                    onClick={() => files.current[field.name]?.click()}
                    className={TILE_CONTROL}
                  >
                    <span className="flex h-8 w-8 flex-none items-center justify-center overflow-hidden rounded-lg border-2 border-foreground bg-muted">
                      {picture ? (
                        <img src={picture} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <ImageOff aria-hidden className="h-4 w-4 text-muted-foreground" />
                      )}
                    </span>
                    <span className={TILE_NAME}>{labelOf(field)}</span>
                  </button>
                  <input
                    ref={(input) => {
                      files.current[field.name] = input
                    }}
                    type="file"
                    accept={PICTURE_TYPES.join(",")}
                    className="hidden"
                    onChange={(event) =>
                      upload.pick(
                        event.target,
                        {
                          maxSide: ["icon", "avatar"].includes(setting.variable) ? FACE_SIDE : PICTURE_SIDE,
                          maxBytes: MAX_ITEM_IMAGE_BYTES,
                        },
                        (dataUri) => onSet(field, dataUri)
                      )
                    }
                  />
                </>
              )
            } else {
              const theirs = valueOf(field)
              const [six, alpha] = inSix(String(setting && !isColor(theirs) ? setting.today : theirs))
              face = (
                <label className={TILE_CONTROL}>
                  <input
                    id={control}
                    type="color"
                    value={six}
                    onChange={(event) => onSet(field, event.target.value + alpha)}
                    className="h-8 w-8 flex-none cursor-pointer appearance-none overflow-hidden rounded-lg border-2 border-foreground bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-0"
                  />
                  <span className={TILE_NAME}>{labelOf(field)}</span>
                </label>
              )
            }
            return (
              <li key={field.name}>
                <div className={TILE}>
                  {face}
                  {setting && changed && (
                    <button
                      type="button"
                      aria-label={t("backTo", { name: labelOf(field) })}
                      onClick={() => onSet(field, field.value)}
                      className="flex h-11 w-11 flex-none items-center justify-center rounded-xl text-link hover:bg-accent"
                    >
                      <RotateCcw aria-hidden className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {upload.error && (
        <p role="alert" className="text-[13px] font-bold text-destructive">
          {upload.error}
        </p>
      )}

      {others.map((field) => {
        const control = `${id}-field-${field.name}`
        const declared = Number(field.value)
        return (
          <div key={field.name} className="space-y-1.5">
            <label htmlFor={control} className="block text-[14px] font-bold">
              {labelOf(field)}
            </label>
            {field.type === "number" ? (
              <div className="w-[200px]">
                <NumberInput
                  id={control}
                  value={Number(valueOf(field))}
                  onChange={(value) => onSet(field, value)}
                  min={Math.min(0, declared * 2)}
                  max={declared > 100 ? declared * 2 : 100}
                />
              </div>
            ) : field.type === "data" ? (
              <Select value={String(valueOf(field))} onValueChange={(value) => onSet(field, value)}>
                <SelectTrigger id={control}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    // One the plugin does not have is still what the drawing says
                    ...(choices.some((choice) => choice.value === valueOf(field))
                      ? []
                      : [{ value: String(valueOf(field)), label: String(valueOf(field)).slice(1) }]),
                    ...choices,
                  ].map((choice) => (
                    <SelectItem key={choice.value} value={choice.value} className="min-h-11 text-[15px]">
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                id={control}
                maxLength={200}
                value={String(valueOf(field))}
                onChange={(event) => onSet(field, event.target.value)}
              />
            )}
          </div>
        )
      })}
    </section>
  )
}
