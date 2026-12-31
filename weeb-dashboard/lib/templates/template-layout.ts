import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import type { PluginMetadata, SectionConfigOption } from "@weeb/weeb-plugins/plugins/metadata"

/**
 * What a template shares with whoever uses it: which plugins and sections are on, and
 * the choices made in each section's options. Not who made it.
 *
 * A template's pluginsConfig is its author's own saved config, so it carries the
 * author's username and the other requiredFields (repository owner, Stack Overflow id,
 * 16personalities URL), plus whatever they typed into free-text options: section
 * titles, an introduction, their list of websites, featured repositories. Options with
 * a closed set of values (boolean, number, select) are layout; anything else is
 * content and stays with the author.
 *
 * The drawing a Custom section shows (`custom_svg`, and `custom_svg_narrow`, its phone
 * version) is the exception: sharing it is what a template is for. One that is only kept,
 * while the section shows a design of the gallery, stays with the author. Of a drawing's
 * settings (`custom_fields`) go the numbers and the colors: a choice of data (`@followers`)
 * stays with the typed caption that names it.
 *
 * The API applies this before a template leaves for anyone but its owner
 * (template-for-viewer, which also checks each drawing), and the
 * wizard applies it again on load, so "Use template" always starts from the layout
 * with the identity fields empty, the same as a fresh wizard, whoever made it.
 */

export interface TemplatePluginLayout {
  enabled: boolean
  sections: string[]
  sectionConfigs: Record<string, Record<string, unknown>>
}

export type TemplateLayout = Record<string, TemplatePluginLayout>

/** uiConfig keys a template may carry. terminalHeaderText is free text, so it is not one. */
export interface TemplateUiLayout {
  hideTerminalEmojis?: boolean
  hideTerminalHeader?: boolean
  hideTerminalCommand?: boolean
  animations?: boolean
  colorMode?: "auto"
  fontFamily?: string
  customThemeColors?: Record<string, string>
}

const METADATA = PLUGINS_METADATA as Record<string, PluginMetadata>

/**
 * Closed-choice options a template still must not carry, because they decide which of
 * the user's own private data goes on a public card. Someone else's template turning
 * one on would publish what the user never chose to show.
 */
const PRIVACY_OPTIONS = new Set(["repositories_use_private"])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** D1 json columns come back parsed, but older rows and some callers hand over the raw string. */
function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value)
      return isRecord(parsed) ? parsed : {}
    } catch {
      return {}
    }
  }
  return isRecord(value) ? value : {}
}

/**
 * The engine's MAX_TEMPLATE_CHARS, repeated: this file is in the wizard's store, and even a
 * constant taken from the engine brings the whole filter there. Its test holds the two equal.
 */
const MAX_DRAWING_CHARS = 250_000

/** As the drawing engine reads a color: any other text was typed. */
const COLOR = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i

function settingsLayout(value: unknown): Record<string, unknown> | undefined {
  if (!isRecord(value)) return undefined
  const kept = Object.entries(value).filter(
    ([, setting]) => Number.isFinite(setting) || (typeof setting === "string" && COLOR.test(setting))
  )
  return kept.length > 0 ? Object.fromEntries(kept) : undefined
}

/** What of a saved value the layout carries, or undefined for nothing. */
function layoutValue(option: SectionConfigOption, value: unknown): unknown {
  switch (option.type) {
    case "boolean":
      return typeof value === "boolean" ? value : undefined
    case "number":
      return typeof value === "number" && Number.isFinite(value) ? value : undefined
    case "select":
      return typeof value === "string" && (option.options ?? []).some((choice) => choice.value === value)
        ? value
        : undefined
    case "drawing":
      return typeof value === "string" && value.length <= MAX_DRAWING_CHARS ? value : undefined
    case "drawing-fields":
      return settingsLayout(value)
    default:
      return undefined
  }
}

function sectionLayout(
  metadata: PluginMetadata,
  sectionId: string,
  saved: unknown
): Record<string, unknown> | undefined {
  if (!isRecord(saved)) return undefined
  const section = metadata.sections.find((s) => s.id === sectionId)
  const options = [...(section?.configOptions ?? []), ...(metadata.globalConfigOptions ?? [])]

  const kept: Record<string, unknown> = {}
  for (const option of options) {
    if (PRIVACY_OPTIONS.has(option.key)) continue
    if (!(option.key in saved)) continue
    const value = layoutValue(option, saved[option.key])
    if (value !== undefined) kept[option.key] = value
  }
  // The phone version goes wherever the drawing does, whether or not the metadata lists it.
  const drawing = options.find((option) => option.key === "custom_svg")
  const narrow = drawing && layoutValue(drawing, saved.custom_svg_narrow)
  if (narrow !== undefined) kept.custom_svg_narrow = narrow
  if (kept.custom_design !== "own") {
    delete kept.custom_svg
    delete kept.custom_svg_narrow
  }
  return Object.keys(kept).length > 0 ? kept : undefined
}

/** The plugin layout a template may share. Unknown plugins and sections are dropped. */
export function templateLayout(pluginsConfig: unknown): TemplateLayout {
  const layout: TemplateLayout = {}

  for (const [pluginName, config] of Object.entries(asRecord(pluginsConfig))) {
    const metadata = METADATA[pluginName]
    if (!metadata || !isRecord(config)) continue

    const knownSections = new Set(metadata.sections.map((s) => s.id))
    const sections = Array.isArray(config.sections)
      ? config.sections.filter((s): s is string => typeof s === "string" && knownSections.has(s))
      : []

    const savedSectionConfigs = isRecord(config.sectionConfigs) ? config.sectionConfigs : {}
    const sectionConfigs: Record<string, Record<string, unknown>> = {}
    for (const sectionId of sections) {
      const kept = sectionLayout(metadata, sectionId, savedSectionConfigs[sectionId])
      if (kept) sectionConfigs[sectionId] = kept
    }

    layout[pluginName] = { enabled: config.enabled !== false, sections, sectionConfigs }
  }

  return layout
}

/** The presentation flags a template may share. */
export function templateUiLayout(uiConfig: unknown): TemplateUiLayout {
  const saved = asRecord(uiConfig)
  const ui: TemplateUiLayout = {}

  for (const key of ["hideTerminalEmojis", "hideTerminalHeader", "hideTerminalCommand", "animations"] as const) {
    if (typeof saved[key] === "boolean") ui[key] = saved[key]
  }
  if (typeof saved.fontFamily === "string") ui.fontFamily = saved.fontFamily
  if (saved.colorMode === "auto") ui.colorMode = "auto"
  if (isRecord(saved.customThemeColors)) {
    const colors = Object.entries(saved.customThemeColors).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string"
    )
    if (colors.length > 0) ui.customThemeColors = Object.fromEntries(colors)
  }

  return ui
}
