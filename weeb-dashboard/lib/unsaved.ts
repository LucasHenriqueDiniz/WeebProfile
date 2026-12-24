import type { StoreApi } from "zustand"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { selectEnabledPlugins } from "@/stores/wizard-selectors"
import { useWizardStore } from "@/stores/wizard-store"

/**
 * The changes of a card that were not saved, kept in this browser until they are. Whoever leaves
 * the editor, by any way out, finds them when the card is opened again. Never an account's key:
 * those are not in the editors' stores.
 */
export const UNSAVED_KEY = "weeb:unsaved"

/** A new card has no id yet: one place for each kind. */
export const NEW_PROFILE = "new-profile"
export const NEW_REPOSITORY = "new-repository"

const MOST = 10
const TOO_OLD_MS = 30 * 24 * 60 * 60 * 1000

type Unsaved = Record<string, { at: number; card: object }>

function read(): Unsaved {
  try {
    const kept = JSON.parse(localStorage.getItem(UNSAVED_KEY) ?? "{}") as Unsaved
    return Object.fromEntries(
      Object.entries(kept)
        .filter(([, one]) => one?.card && typeof one.card === "object" && Date.now() - one.at < TOO_OLD_MS)
        .sort(([, a], [, b]) => b.at - a.at)
        .slice(0, MOST)
    )
  } catch {
    return {}
  }
}

function write(unsaved: Unsaved) {
  try {
    if (Object.keys(unsaved).length > 0) localStorage.setItem(UNSAVED_KEY, JSON.stringify(unsaved))
    else localStorage.removeItem(UNSAVED_KEY)
  } catch {
    // Storage blocked or full: the changes last while the editor is open.
  }
}

export const unsavedCard = (id: string): object | null => read()[id]?.card ?? null

export const keepUnsaved = (id: string, card: object) => write({ ...read(), [id]: { at: Date.now(), card } })

export function forgetUnsaved(id: string) {
  const { [id]: found, ...others } = read()
  if (found) write(others)
}

/** What an editor saves of its card, and how a card kept here goes back into it. */
export interface Editor {
  store: Pick<StoreApi<any>, "getState" | "subscribe">
  /** Null for a new card with nothing on it. */
  card: () => object | null
  resume: (card: object) => void
}

const styleOf = ({
  style,
  size,
  theme,
  hideTerminalEmojis,
  hideTerminalHeader,
  hideTerminalCommand,
  fontFamily,
  terminalHeaderText,
  customCss,
  customThemeColors,
  colorMode,
}: ReturnType<typeof useWizardStore.getState> | ReturnType<typeof useRepositoryWizardStore.getState>) => ({
  style,
  size,
  theme,
  hideTerminalEmojis,
  hideTerminalHeader,
  hideTerminalCommand,
  fontFamily,
  terminalHeaderText,
  customCss,
  customThemeColors,
  colorMode,
})

export const PROFILE_EDITOR: Editor = {
  store: useWizardStore,
  card: () => {
    const state = useWizardStore.getState()
    const enabled = selectEnabledPlugins(state)
    if (!state.editingSvgId && enabled.length === 0) return null
    return {
      ...styleOf(state),
      animations: state.animations,
      plugins: Object.fromEntries(enabled),
      pluginsOrder: enabled.map(([name]) => name),
    }
  },
  resume: (card) => useWizardStore.getState().resume(card),
}

export const REPOSITORY_EDITOR: Editor = {
  store: useRepositoryWizardStore,
  card: () => {
    const state = useRepositoryWizardStore.getState()
    const { owner, repo, sections, sectionConfigs } = state
    return { ...styleOf(state), owner, repo, sections, sectionConfigs }
  },
  resume: (card) => useRepositoryWizardStore.setState(card),
}

export const textOf = (editor: Editor) => JSON.stringify(editor.card())

let following: { id: string; stop: () => void; saved: () => void } | null = null

/** The store is about to hold another card, which is not a change of the one in the editor. */
export const stopFollowing = () => following?.stop()

/**
 * Keeps the card in `editor` at each change, while it is not as `saved`. Returns how to stop,
 * which tells whether something was left unsaved.
 */
export function followCard(id: string, editor: Editor, saved: string): () => boolean {
  let base = saved
  let changed = textOf(editor) !== base
  stopFollowing()
  const stop = editor.store.subscribe(() => {
    const card = editor.card()
    changed = card !== null && JSON.stringify(card) !== base
    if (changed) keepUnsaved(id, card!)
    else forgetUnsaved(id)
  })
  const mine = {
    id,
    stop,
    saved: () => {
      changed = false
      // A new card has an id from then on, and its editor is emptied.
      if (id === NEW_PROFILE || id === NEW_REPOSITORY) stop()
      else base = textOf(editor)
    },
  }
  following = mine
  return () => {
    stop()
    if (following === mine) following = null
    return changed
  }
}

/** The card reached the server as it is in the editor. */
export function cardSaved(id: string) {
  forgetUnsaved(id)
  if (following?.id === id) following.saved()
}
