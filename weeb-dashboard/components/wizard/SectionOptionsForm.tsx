"use client"

import { useRef, useState, type ComponentProps } from "react"
import { ExternalLink, HelpCircle, Plus, X } from "lucide-react"
import {
  getSectionConfigOptions,
  PLUGINS_METADATA,
  type SectionConfigOption,
} from "@weeb/weeb-plugins/plugins/metadata"
import { cardOptions, normalizeUrl, sanitizeItems } from "@weeb/weeb-plugins/plugins/websites/items"
import { alongside, Later } from "@/components/loading/Later"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NumberInput } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useTranslations } from "@/i18n/use-translations"
import { titleOptionOf } from "@/lib/plugins/catalog"
import { usePluginI18n } from "@/lib/plugins/i18n-helper"
import { publicRequiredFields } from "@/lib/plugins/required-fields"
import { translateItemFields } from "@/lib/plugins/item-fields-i18n"
import { cn } from "@/lib/utils"
import type { ObjectArrayItem, ObjectArrayItemField } from "./ObjectArrayInput"

// They check a picture with the code that draws the card, which the editor does not wait for.
const ImageInput = alongside(import("./ImageInput").then((module) => module.ImageInput))
const ObjectArrayInput = alongside(import("./ObjectArrayInput").then((module) => module.ObjectArrayInput))
// It brings the plugins' code
const SiteDrawing = alongside(import("./custom/SiteDrawing").then((module) => module.SiteDrawing))
const SITE_NOTE = "text-[13px] leading-snug text-muted-foreground"
const fieldWaiting = <div className="h-[108px] animate-pulse rounded-xl bg-muted" />

type Config = Record<string, any>
type Option = SectionConfigOption & { helpUrl?: string }

/** A section's options, without the account's own fields: those are asked for once, above the sections. */
export const optionsOf = (plugin: string, section: string): Option[] => {
  const name = plugin as keyof typeof PLUGINS_METADATA
  const account = publicRequiredFields(PLUGINS_METADATA[name] ?? {})
  return (getSectionConfigOptions(name, section) as Option[]).filter((option) => !account.includes(option.key))
}

/** Whether a section lets the person change anything. */
export const hasOptions = (plugin: string, section: string): boolean => optionsOf(plugin, section).length > 0

interface SectionOptionsFormProps {
  plugin: string
  section: string
  sectionConfig: Config
  onConfigChange: (config: Config) => void
  /** Which card this is: what no card stores is remembered under it. */
  card?: string
}

/**
 * What one section lets the person change. There is no "save": each change goes to the card
 * and shows in the preview at once. The pair every section has, renaming and hiding its title,
 * comes last, after what is its own. Give it a `key` per section: it reads the config once.
 */
export function SectionOptionsForm({
  plugin,
  section,
  sectionConfig,
  onConfigChange,
  card = "new",
}: SectionOptionsFormProps) {
  const t = useTranslations("wizard.sectionConfig")
  const tSites = useTranslations("wizard.custom.sites")
  const options = optionsOf(plugin, section)

  // An unset option starts at the plugin's own default, the text the card already
  // shows. Not the translated one (i18nKey.defaultValue): the field then disagreed
  // with the card ("Estatísticas de Anime" over "Anime Statistics"), and the first
  // change to any option here saved it, switching the card title's language without
  // the user touching the title.
  const [config, setConfig] = useState<Config>(() =>
    Object.fromEntries(options.map((option) => [option.key, sectionConfig[option.key] ?? option.defaultValue]))
  )

  // A list writes its last change while it goes away, with the `update` it had
  const latest = useRef(config)
  const update = (key: string, value: unknown) => {
    const next = { ...latest.current, [key]: value }
    latest.current = next
    setConfig(next)
    onConfigChange(next)
  }

  // Each site of these two styles is a drawing, shown and changed on top of its fields
  const drawsSites =
    plugin === "websites" && (config.websites_variant === "banner" || config.websites_variant === "pill")
  const above: ComponentProps<typeof ObjectArrayInput>["above"] = drawsSites
    ? (item, index, change) => {
        const address = normalizeUrl(item.url)?.toString()
        if (!address) return null
        // As the card counts them: each address once, and only so many
        const sites = config.websites_items as Parameters<typeof sanitizeItems>[0]
        const at = sanitizeItems(sites, sites.length).findIndex((site) => (site.item as unknown) === item)
        const { max } = cardOptions(config as Parameters<typeof cardOptions>[0])
        return (
          // By its address: moving a site never leaves one's open panel on another
          <div key={address} className="space-y-2">
            {at < 0 && <p className={SITE_NOTE}>{tSites("repeated")}</p>}
            {at >= max && <p className={SITE_NOTE}>{tSites("beyond", { max })}</p>}
            {at >= 0 && (
              <Later waiting={fieldWaiting}>
                <SiteDrawing
                  card={card}
                  item={item}
                  index={index}
                  items={config.websites_items}
                  config={config}
                  change={change}
                />
              </Later>
            )}
          </div>
        )
      }
    : undefined

  const title = options.filter((option) => titleOptionOf(section, option.key))
  const own = options.filter((option) => !titleOptionOf(section, option.key))
  const row = (option: Option) => (
    <OptionRow
      key={option.key}
      option={option}
      id={`${plugin}-${section}-${option.key}`}
      value={config[option.key] ?? option.defaultValue}
      onChange={(value) => update(option.key, value)}
      above={above}
    />
  )

  return (
    <div className="space-y-5">
      {own.length > 0 && <div className="space-y-5">{own.map(row)}</div>}
      {title.length > 0 && (
        <fieldset className={cn("space-y-4", own.length > 0 && "border-t-2 border-border pt-4")}>
          <legend className="sr-only">{t("titleGroup")}</legend>
          {title.map(row)}
        </fieldset>
      )}
    </div>
  )
}

function OptionRow({
  option,
  id,
  value,
  onChange,
  above,
}: {
  option: Option
  id: string
  value: any
  onChange: (value: unknown) => void
  above?: ComponentProps<typeof ObjectArrayInput>["above"]
}) {
  const t = useTranslations("wizard.sectionConfig")
  const tPlugins = useTranslations("wizard.plugins")
  const { tWithFallback } = usePluginI18n()
  const translated = (key: string | undefined, text: string | undefined) =>
    key && text ? tWithFallback(key.replace(/^plugins\./, ""), text) : text

  const label = translated(option.i18nKey?.label, option.label) ?? option.label
  const description = translated(option.i18nKey?.description, option.description)
  const tooltip = translated(option.i18nKey?.tooltip, option.tooltip)
  const heading = (
    <span className="flex items-center gap-1.5">
      <Label htmlFor={id} className="text-[15px] font-bold">
        {label}
      </Label>
      {tooltip && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger type="button" aria-label={t("help", { option: label })} className="rounded-full">
              <HelpCircle className="h-4 w-4 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs whitespace-pre-line">
              {tooltip}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      {option.helpUrl && (
        <a
          href={option.helpUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("openHelp")}
          title={t("openHelp")}
          className="rounded text-link"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </span>
  )
  const note = description ? <p className="text-[13px] leading-snug text-muted-foreground">{description}</p> : null

  if (option.type === "boolean") {
    return (
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          {heading}
          {note}
        </div>
        <Switch id={id} checked={!!value} onCheckedChange={onChange} />
      </div>
    )
  }

  if (option.type === "number") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-48 space-y-1">
          {heading}
          {note}
        </div>
        <div className="w-[190px]">
          <NumberInput
            id={id}
            value={typeof value === "number" ? value : (option.defaultValue as number) || 0}
            onChange={onChange}
            min={option.min}
            max={option.max}
            step={option.step}
            showStepper={true}
          />
          {option.min !== undefined && option.max !== undefined && (
            <p className="mt-1 text-center text-[13px] text-muted-foreground">
              {t("range", { min: option.min, max: option.max })}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {heading}
      {option.type === "string" && (
        <Input
          id={id}
          type="text"
          value={value ?? ""}
          // The text the card shows while the field is empty.
          placeholder={typeof option.defaultValue === "string" ? option.defaultValue : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {option.type === "image" && (
        <Later waiting={fieldWaiting}>
          <ImageInput id={id} value={typeof value === "string" ? value : ""} onChange={onChange} />
        </Later>
      )}
      {option.type === "select" && option.options && (
        <Select value={value || option.defaultValue} onValueChange={onChange}>
          <SelectTrigger id={id}>
            <SelectValue placeholder={tPlugins("selectOption")} />
          </SelectTrigger>
          <SelectContent>
            {option.options.map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {translated(option.i18nKey?.options?.[choice.value], choice.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {option.type === "array" && (
        <ArrayInput
          id={id}
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
          placeholder={description || t("arrayPlaceholder")}
        />
      )}
      {option.type === "object-array" && option.itemFields && (
        <Later waiting={fieldWaiting}>
          <ObjectArrayInput
            value={(Array.isArray(value) ? value : []) as ObjectArrayItem[]}
            itemFields={translateItemFields(option.itemFields as ObjectArrayItemField[], tWithFallback)}
            maxItems={option.maxItems}
            addLabel={t("addItem", { item: label.toLowerCase() })}
            onChange={onChange}
            above={above}
          />
        </Later>
      )}
      {option.type !== "array" && note}
    </div>
  )
}

/** A list of short texts: type one, press Enter. */
interface ArrayInputProps {
  id: string
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
}

function ArrayInput({ id, value, onChange, placeholder }: ArrayInputProps) {
  const t = useTranslations("wizard.sectionConfig")
  const [inputValue, setInputValue] = useState("")

  const handleAdd = () => {
    const trimmed = inputValue.trim()
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed])
      setInputValue("")
    }
  }

  const handleRemove = (itemToRemove: string) => {
    onChange(value.filter((item) => item !== itemToRemove))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      handleAdd()
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          id={id}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || t("arrayPlaceholder")}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("arrayAdd")}
          onClick={handleAdd}
          disabled={!inputValue.trim() || value.includes(inputValue.trim())}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((item, index) => (
            <Badge key={index} variant="secondary" className="flex items-center gap-1.5 px-2 py-1">
              <span>{item}</span>
              <button
                type="button"
                onClick={() => handleRemove(item)}
                className="ml-1 rounded-full hover:bg-destructive/20 p-0.5 transition-colors"
                aria-label={t("removeValue", { item })}
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      {value.length === 0 && <p className="text-[13px] text-muted-foreground">{t("arrayEmpty")}</p>}
    </div>
  )
}
