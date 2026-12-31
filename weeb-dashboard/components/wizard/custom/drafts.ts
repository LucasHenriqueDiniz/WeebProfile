/** What was typed and no card stores, kept in memory so that leaving the panel and coming back finds it. */
import type { CustomOptions, FieldValues } from "@weeb/weeb-plugins/custom"

/** The idea being written for the AI, by drawing. */
export const ideas = new Map<string, string>()

/** What was pasted and is not a drawing yet: without an `error` there is none in it. */
export interface Pasted {
  text: string
  /** The `DrawingError` of the drawing in it. */
  error?: unknown
}
/** By drawing, the ones for its phone version apart. */
export const answers = new Map<string, Pasted>()
export const phoneKey = (key: string) => `${key}:phone`

/** What was set in each design, by its id. */
export type DesignSettings = Record<string, FieldValues>

const panels = new Map<string, { card: CustomOptions; settings: DesignSettings }>()

const heldBy = (card: CustomOptions) =>
  JSON.stringify([card.custom_design, card.custom_svg, card.custom_svg_narrow, card.custom_fields ?? {}])

/** `card`: what it holds now. */
export function keepSettings(key: string, card: CustomOptions, settings: DesignSettings) {
  panels.set(key, { card, settings })
}

/**
 * The settings of the designs when the panel of a drawing opens again. Over a card that holds
 * something else, as another new one, they are gone and so are the answers pasted.
 */
export function reopen(key: string, card: CustomOptions): DesignSettings {
  const found = panels.get(key)
  if (found && heldBy(found.card) === heldBy(card)) return found.settings
  for (const each of [key, phoneKey(key)]) answers.delete(each)
  keepSettings(key, card, {})
  return {}
}

/** Code with a mistake. `base` is the drawing it was typed over; over another one it is gone. */
export interface Draft {
  text: string
  /** The `DrawingError` of the text; without one it is stored, or about to be. */
  error?: unknown
}

const kept = new Map<string, { base: string | undefined; draft: Draft }>()

export function keepDraft(key: string, base: string | undefined, draft: Draft | null) {
  if (draft?.error) kept.set(key, { base, draft })
  else kept.delete(key)
}

export function keptDraft(key: string, base: string | undefined): Draft | null {
  const found = kept.get(key)
  return found && found.base === base ? found.draft : null
}
