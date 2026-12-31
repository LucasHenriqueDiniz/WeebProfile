"use client"

import { useId } from "react"
import { RotateCcw } from "lucide-react"
import type { DrawingField, FieldValues } from "@weeb/weeb-plugins/custom"
import { Input } from "@/components/ui/input"
import { NumberInput } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTranslations } from "@/i18n/use-translations"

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

/** The settings a drawing declares: its colors first, then the rest, one per line. */
export function DrawingFields({
  fields,
  given,
  labelOf,
  choices,
  onSet,
  onOriginal,
}: {
  fields: DrawingField[]
  given: FieldValues
  labelOf: (field: DrawingField) => string
  choices: DataChoice[]
  onSet: (field: DrawingField, value: string | number) => void
  onOriginal: () => void
}) {
  const t = useTranslations("wizard.custom.adjust")
  const id = useId()
  if (!fields.length) return null

  const colors = fields.filter((field) => field.type === "color")
  const others = fields.filter((field) => field.type !== "color")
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

      {colors.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
          {colors.map((field) => {
            const [six, alpha] = inSix(String(valueOf(field)))
            return (
              <li key={field.name}>
                <label className="flex h-full min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-2 border-border bg-card py-1.5 pl-2 pr-2.5 hover:border-foreground">
                  <input
                    type="color"
                    value={six}
                    onChange={(event) => onSet(field, event.target.value + alpha)}
                    className="h-8 w-8 flex-none cursor-pointer appearance-none overflow-hidden rounded-lg border-2 border-foreground bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-0"
                  />
                  <span className="min-w-0 break-words text-[14px] font-bold leading-tight">{labelOf(field)}</span>
                </label>
              </li>
            )
          })}
        </ul>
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
