"use client"

import { useRef, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NumberInput } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { MAX_ITEM_IMAGE_BYTES } from "@weeb/weeb-plugins"
import { useTranslations } from "@/i18n/use-translations"
import { ImageInput } from "./ImageInput"
import type { ObjectArrayItemField } from "@weeb/weeb-plugins/plugins/metadata"

export type { ObjectArrayItemField }

/**
 * An image inside a list item is a website's thumbnail, drawn at 260x138 in its tile:
 * 640px keeps it sharp at 2x. Each one is kept in the card, and up to 12 share one D1
 * row, hence the smaller limit (MAX_ITEM_IMAGE_BYTES in weeb-plugins).
 */
const ITEM_IMAGE_MAX_SIDE = 640

/** The declared sub-fields, and what `above` stores of an item. */
export type ObjectArrayItem = Record<string, unknown>

interface ObjectArrayInputProps {
  value: ObjectArrayItem[]
  itemFields: ObjectArrayItemField[]
  onChange: (value: ObjectArrayItem[]) => void
  maxItems?: number
  addLabel?: string
  emptyHint?: string
  /**
   * Shown on top of each item. `change` writes into that item wherever it is by then, and takes
   * out what it leaves empty.
   */
  above?: (item: ObjectArrayItem, index: number, change: (patch: ObjectArrayItem) => void) => ReactNode
}

/** Left out of the item: nothing was chosen. */
const unset = (value: unknown): boolean =>
  value === undefined || value === "" || (typeof value === "object" && value !== null && !Object.keys(value).length)

function emptyItem(itemFields: ObjectArrayItemField[]): ObjectArrayItem {
  const item: ObjectArrayItem = {}
  itemFields.forEach((field) => {
    item[field.key] = field.type === "boolean" ? false : field.type === "number" ? 0 : ""
  })
  return item
}

/**
 * Editor de lista de objetos: cada item é um card com os sub-campos declarados
 * em `itemFields` da configOption. Usado pelo tipo `object-array`.
 */
export function ObjectArrayInput({
  value,
  itemFields,
  onChange,
  maxItems,
  addLabel,
  emptyHint,
  above,
}: ObjectArrayInputProps) {
  const tPlugins = useTranslations("wizard.plugins")
  const t = useTranslations("wizard.objectArray")
  // An old card may hold something that is not an item
  const items = Array.isArray(value) ? value.filter((item) => typeof item === "object" && item !== null) : []
  const atLimit = maxItems !== undefined && items.length >= maxItems

  // What the list is now, for who writes after a change and before it comes back
  const latest = useRef(items)
  latest.current = items
  // An item keeps its number while it is changed and moved
  const numbers = useRef(new WeakMap<ObjectArrayItem, number>())
  const last = useRef(0)
  const numberOf = (item: ObjectArrayItem) => {
    const known = numbers.current.get(item)
    if (known !== undefined) return known
    numbers.current.set(item, ++last.current)
    return last.current
  }

  const updateItem = (number: number, patch: ObjectArrayItem, { tidy = false } = {}) => {
    const at = latest.current.findIndex((item) => numberOf(item) === number)
    if (at < 0) return
    const changed = { ...latest.current[at], ...patch }
    if (tidy) for (const key of Object.keys(patch)) if (unset(changed[key])) delete changed[key]
    numbers.current.set(changed, number)
    latest.current = latest.current.map((item, i) => (i === at ? changed : item))
    onChange(latest.current)
  }

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index))
  }

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-[13px] text-muted-foreground">{emptyHint ?? t("empty")}</p>}

      {items.map((item, index) => {
        const number = numberOf(item)
        const missingRequired = itemFields.filter(
          (field) => field.required && String(item?.[field.key] ?? "").trim() === ""
        )

        return (
          <div key={index} className="space-y-3 rounded-2xl border-2 border-border bg-card p-3">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-muted-foreground">#{index + 1}</span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => moveItem(index, -1)}
                  disabled={index === 0}
                  aria-label={t("moveUp")}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => moveItem(index, 1)}
                  disabled={index === items.length - 1}
                  aria-label={t("moveDown")}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => removeItem(index)}
                  aria-label={t("remove")}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {above?.(item, index, (patch) => updateItem(number, patch, { tidy: true }))}

            {itemFields.map((field) => {
              const fieldId = `object-array-${index}-${field.key}`
              const fieldValue = item?.[field.key]

              return (
                <div key={field.key} className="space-y-1.5">
                  <Label htmlFor={fieldId} className="text-[14px] font-bold">
                    {field.label}
                    {field.required && <span className="ml-0.5 text-destructive">*</span>}
                  </Label>

                  {field.type === "string" && (
                    <Input
                      id={fieldId}
                      type="text"
                      value={typeof fieldValue === "string" ? fieldValue : ""}
                      placeholder={field.placeholder}
                      onChange={(e) => updateItem(number, { [field.key]: e.target.value })}
                    />
                  )}

                  {field.type === "number" && (
                    <NumberInput
                      id={fieldId}
                      value={typeof fieldValue === "number" ? fieldValue : 0}
                      onChange={(newValue) => updateItem(number, { [field.key]: newValue })}
                    />
                  )}

                  {field.type === "boolean" && (
                    <Switch
                      id={fieldId}
                      checked={fieldValue === true}
                      onCheckedChange={(checked) => updateItem(number, { [field.key]: checked })}
                    />
                  )}

                  {field.type === "image" && (
                    <ImageInput
                      id={fieldId}
                      value={typeof fieldValue === "string" ? fieldValue : ""}
                      onChange={(newValue) => updateItem(number, { [field.key]: newValue })}
                      maxSide={ITEM_IMAGE_MAX_SIDE}
                      maxBytes={MAX_ITEM_IMAGE_BYTES}
                    />
                  )}

                  {field.type === "select" && field.options && (
                    <Select
                      value={typeof fieldValue === "string" ? fieldValue : ""}
                      onValueChange={(newValue) => updateItem(number, { [field.key]: newValue })}
                    >
                      <SelectTrigger id={fieldId}>
                        <SelectValue placeholder={tPlugins("selectOption")} />
                      </SelectTrigger>
                      <SelectContent>
                        {field.options.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {field.description && <p className="text-[13px] text-muted-foreground">{field.description}</p>}
                </div>
              )
            })}

            {missingRequired.length > 0 && (
              <p className="text-[13px] font-bold">
                {t("missing", { fields: missingRequired.map((field) => field.label).join(", ") })}
              </p>
            )}
          </div>
        )
      })}

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => onChange([...items, emptyItem(itemFields)])}
        disabled={atLimit}
      >
        <Plus aria-hidden />
        {addLabel ?? t("add")}
      </Button>

      {maxItems !== undefined && (
        <p className="text-[13px] text-muted-foreground">{t("count", { count: items.length, max: maxItems })}</p>
      )}
    </div>
  )
}
