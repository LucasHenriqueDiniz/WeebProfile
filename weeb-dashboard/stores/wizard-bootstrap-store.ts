/**
 * Wizard Bootstrap Store
 *
 * Centralized store for wizard data that loads once on mount.
 * Prevents multiple fetches and provides single source of truth.
 *
 * Features:
 * - Bootstrap once on mount (with double-fetch protection)
 * - Secrets presence for ALL plugins (not just enabled)
 * - Profile data (non-sensitive)
 * - No reactive fetching on plugin enable/disable
 * - Saving or removing a key reads the presence again (refreshSecretsPresence)
 */

import { create } from "zustand"
import { profileApi } from "@/lib/api"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { ESSENTIAL_CONFIG_ALIASES } from "../functions/api/_shared/essential-config-aliases"

interface ProfileData {
  username?: string
}

interface SecretsPresence {
  [pluginName: string]: {
    [key: string]: {
      exists: boolean
      updatedAt?: string
      /** Another plugin's key, which this one falls back to (github_repo -> github). */
      shared?: boolean
    }
  }
}

interface MissingSecret {
  pluginName: string
  missingKeys: Array<{ key: string; label: string }>
}

interface SecretsPresenceResponse {
  presence?: SecretsPresence
  missingSecrets?: MissingSecret[]
}

interface WizardBootstrapState {
  // Non-sensitive config
  profile: ProfileData | null

  // Secrets presence only (no values) - for ALL plugins, not just enabled
  secretsPresence: SecretsPresence
  missingSecrets: MissingSecret[]

  // Loading states
  loading: boolean
  error: Error | null

  // PROTECTION: Prevent double-fetch (React Strict Mode)
  initialized: boolean
  bootstrapPromise: Promise<void> | null

  // Actions
  bootstrap: () => Promise<void>
  refreshSecretsPresence: () => Promise<void>
  updateSecretsPresenceOptimistic: (plugin: string, key: string) => void
  reset: () => void
}

/** Reads of the list so far, and which of them the store has. */
let presenceReads = 0
let storedRead = 0

/**
 * Which keys are saved, for ALL plugins (not just enabled), so the UI knows before one is
 * turned on. An older answer that lands last must not undo a newer one, so it comes back
 * empty; until a newer one lands, it is the best there is.
 */
async function readSecretsPresence(): Promise<
  Partial<Pick<WizardBootstrapState, "secretsPresence" | "missingSecrets">>
> {
  const read = ++presenceReads
  const response = await fetch(`/api/secrets/presence?enabledPlugins=${Object.keys(PLUGINS_METADATA).join(",")}`)
  if (!response.ok) {
    throw new Error(`Failed to fetch secrets presence: ${response.statusText}`)
  }
  const data = (await response.json()) as SecretsPresenceResponse
  if (read < storedRead) return {}
  storedRead = read
  return { secretsPresence: data.presence || {}, missingSecrets: data.missingSecrets || [] }
}

export const useWizardBootstrapStore = create<WizardBootstrapState>((set, get) => ({
  profile: null,
  secretsPresence: {},
  missingSecrets: [],
  loading: false,
  error: null,
  initialized: false,
  bootstrapPromise: null,

  bootstrap: async () => {
    const state = get()

    // PROTECTION 1: Already initialized
    if (state.initialized) {
      return
    }

    // PROTECTION 2: Bootstrap in progress (React Strict Mode)
    if (state.bootstrapPromise) {
      return state.bootstrapPromise
    }

    // Create promise and store it
    const promise = (async () => {
      set({ loading: true, error: null })

      try {
        // Fetch profile (non-sensitive)
        const profileData = await profileApi.get()

        const presence = await readSecretsPresence()

        set({
          profile: profileData.profile || null,
          ...presence,
          initialized: true,
          loading: false,
          bootstrapPromise: null, // Clear promise on success
        })
      } catch (error) {
        console.error("Bootstrap error:", error)
        set({
          error: error instanceof Error ? error : new Error("Bootstrap failed"),
          loading: false,
          bootstrapPromise: null, // Clear promise on error
        })
      }
    })()

    set({ bootstrapPromise: promise })
    return promise
  },

  refreshSecretsPresence: async () => {
    try {
      set(await readSecretsPresence())
    } catch (error) {
      console.error("Error refreshing secrets presence:", error)
      // Don't set error state here - the UI can still use stale data, and the next editor
      // to open reads the list again.
      set({ initialized: false })
    }
  },

  updateSecretsPresenceOptimistic: (plugin: string, key: string) => {
    set((state) => {
      const saved = { exists: true, updatedAt: new Date().toISOString() }
      // New objects for the plugins too: PluginCard's memo compares them with the old ones.
      const newPresence = {
        ...state.secretsPresence,
        [plugin]: { ...state.secretsPresence[plugin], [key]: saved },
      }

      // The plugins that read this key when they have none of their own (github_repo -> github)
      const readers = Object.keys(ESSENTIAL_CONFIG_ALIASES).filter((reader) => {
        const own = state.secretsPresence[reader]?.[key]
        return ESSENTIAL_CONFIG_ALIASES[reader] === plugin && !(own?.exists && !own.shared)
      })
      for (const reader of readers) {
        newPresence[reader] = { ...state.secretsPresence[reader], [key]: { ...saved, shared: true } }
      }

      // Remover de missingSecrets
      const newMissingSecrets = state.missingSecrets
        .map((ms) => {
          if (ms.pluginName === plugin || readers.includes(ms.pluginName)) {
            return {
              ...ms,
              missingKeys: ms.missingKeys.filter((k) => k.key !== key),
            }
          }
          return ms
        })
        .filter((ms) => ms.missingKeys.length > 0)

      return {
        secretsPresence: newPresence,
        missingSecrets: newMissingSecrets,
      }
    })
  },

  reset: () => {
    set({
      profile: null,
      secretsPresence: {},
      missingSecrets: [],
      loading: false,
      error: null,
      initialized: false,
      bootstrapPromise: null,
    })
  },
}))
