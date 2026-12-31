/** What was typed and no card stores, kept in memory so that leaving the panel and coming back finds it. */

/** The idea being written for the AI, by drawing. */
export const ideas = new Map<string, string>()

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
