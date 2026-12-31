import { useEffect, useRef, useState } from "react"
import { keepDraft, keptDraft, type Draft } from "./drafts"

/** How long after the last key the code is checked and stored. */
export const CHECK_MS = 300

/**
 * What is being typed in the code. `store` checks a text and stores it on the card, or throws
 * what is wrong with it: a text with a mistake stays here, and the card keeps the last good one.
 */
export function useDrawingDraft(key: string, base: () => string | undefined, store: (text: string) => void) {
  const [draft, setDraft] = useState<Draft | null>(() => keptDraft(key, base()))
  const current = useRef(draft)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const stored = useRef(store)
  stored.current = store

  const set = (next: Draft | null) => {
    current.current = next
    setDraft(next)
    keepDraft(key, base(), next)
  }

  const commit = (text: string) => {
    try {
      stored.current(text)
      set({ text })
    } catch (error) {
      set({ text, error })
    }
  }

  /** Checks now what was still waiting for the typing to stop. */
  const flush = () => {
    if (timer.current === undefined) return
    clearTimeout(timer.current)
    timer.current = undefined
    commit(current.current!.text)
  }
  const flushRef = useRef(flush)
  flushRef.current = flush
  useEffect(() => () => flushRef.current(), [])

  return {
    draft,
    current,
    flush,
    set,
    type(text: string) {
      // The mistake stays on the screen until the text is checked again
      set({ text, error: current.current?.error })
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        timer.current = undefined
        commit(text)
      }, CHECK_MS)
    },
    /** The cursor left the code: what was stored, without what was taken out, is what shows. */
    leave() {
      flush()
      if (!current.current?.error) set(null)
    },
  }
}
