/**
 * Where the person is in the editor, kept across reloads: the tab, the plugin open in it and
 * the section whose options are open. It belongs to one card: another one starts afresh, or a
 * new card would open on the plugin edited last week.
 */

import { useEffect, useState } from "react"

export const WIZARD_UI_STATE_KEY = "wizard-ui-state"

export type WizardTab = "plugins" | "order" | "style"

interface WizardUIState {
  activeTab: WizardTab
  selectedPlugin: string | null
  selectedSection: string | null
}

const TABS: readonly string[] = ["plugins", "order", "style"]
const text = (value: unknown) => (typeof value === "string" ? value : null)

function load(card: string, start: WizardTab): WizardUIState {
  const fallback: WizardUIState = { activeTab: start, selectedPlugin: null, selectedSection: null }
  try {
    const stored = JSON.parse(localStorage.getItem(WIZARD_UI_STATE_KEY) ?? "{}")
    if (stored.card !== card) return fallback
    return {
      activeTab: TABS.includes(stored.activeTab) ? stored.activeTab : start,
      selectedPlugin: text(stored.selectedPlugin),
      selectedSection: text(stored.selectedSection),
    }
  } catch {
    return fallback
  }
}

/** For a card that starts now: the last new one may have been left open somewhere. */
export function forgetWizardUIState() {
  try {
    localStorage.removeItem(WIZARD_UI_STATE_KEY)
  } catch {
    // Storage blocked: there is nothing to forget.
  }
}

/** `card`: the id of the card being edited, or "new". `start`: the tab a card opens on. */
export function useWizardUIState(card: string, start: WizardTab) {
  const [state, setState] = useState(() => load(card, start))

  useEffect(() => {
    try {
      localStorage.setItem(WIZARD_UI_STATE_KEY, JSON.stringify({ card, ...state }))
    } catch {
      // Storage blocked: the view state lasts until the page reloads.
    }
  }, [card, state])

  return {
    ...state,
    setActiveTab: (activeTab: WizardTab) => setState((current) => ({ ...current, activeTab })),
    /** Opens the list of plugins (null), a plugin, or the options of one of its sections. */
    open: (selectedPlugin: string | null, selectedSection: string | null = null) =>
      setState({ activeTab: "plugins", selectedPlugin, selectedSection }),
  }
}
