import { create } from "zustand"
import { persist } from "zustand/middleware"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"

// Temporary implementations
const getPluginMetadata = (name: string) => (PLUGINS_METADATA as Record<string, any>)[name] || {}
const getEnabledPlugins = (config?: any) => Object.keys(config || {}).filter((name) => config?.[name]?.enabled)
import { applyPluginDefaults } from "@/lib/config/plugin-defaults"
import { accountKeys } from "@/lib/plugins/required-fields"
import { starterSections } from "@/lib/plugins/starter"
import { templateLayout, templateUiLayout } from "@/lib/templates/template-layout"
import { PREVIEW_PLUGINS, previewToTemplate, type PreviewRequest } from "@/lib/preview/public-preview"

export interface PluginConfig {
  enabled: boolean
  username?: string
  sections: string[]
  sectionConfigs: Record<string, Record<string, unknown>> // sectionId -> { optionKey: value }
  fields: Record<string, unknown> // Extra plugin-level fields if needed
}

export interface WizardState {
  /**
   * The saved card the store holds while it is being edited; null for a new card. The
   * edit page and the "new card" page share this persisted store, and without it the
   * new page took the card being edited for a draft to resume.
   */
  editingSvgId: string | null
  // Basic info (auto-generated, não é mais um step)
  name: string
  slug: string
  useProfileConfig: boolean

  // Step 1: Plugins
  plugins: Record<string, PluginConfig> // Fully dynamic
  pluginsOrder: string[]

  // Step 2: Style
  style: "default" | "terminal"
  size: "half" | "full"
  theme: string // Unified theme field (replaces terminalTheme and defaultTheme)
  hideTerminalEmojis: boolean
  hideTerminalHeader: boolean
  hideTerminalCommand: boolean
  fontFamily: string
  terminalHeaderText: string
  animations: boolean // Opt-in card animations, stored in ui_config.animations
  customCss: string
  customThemeColors: Record<string, string> // Custom theme colors (only used when theme === 'custom')
  // "auto": the card follows the light/dark theme of the page that shows it (GitHub's).
  colorMode: "fixed" | "auto"

  // Step 3: Preview
  previewUrl: string | null

  // Essential configs validation
  pluginsHaveMissingEssentialConfigs: boolean

  // Step 4: Preview
  currentStep: number
  isValid: {
    step1: boolean
    step2: boolean
    step3: boolean
    step4: boolean
  }

  // Actions
  setStep: (step: number) => void
  setBasicInfo: (name: string, slug: string, useProfileConfig?: boolean) => void
  setPluginConfig: (plugin: string, config: Partial<PluginConfig>) => void
  togglePlugin: (plugin: string) => void
  setPluginSections: (plugin: string, sections: string[]) => void
  setPluginRequiredField: (plugin: string, field: string, value: string) => void
  setSectionConfig: (plugin: string, sectionId: string, config: Record<string, unknown>) => void
  setPluginsHaveMissingEssentialConfigs: (value: boolean) => void
  setStyle: (style: "default" | "terminal") => void
  setSize: (size: "half" | "full") => void
  setTheme: (theme: string) => void
  setCustomCss: (css: string) => void
  setHideTerminalEmojis: (hide: boolean) => void
  setHideTerminalHeader: (hide: boolean) => void
  setHideTerminalCommand: (hide: boolean) => void
  setFontFamily: (fontFamily: string) => void
  setColorMode: (colorMode: "fixed" | "auto") => void
  setTerminalHeaderText: (text: string) => void
  setAnimations: (animations: boolean) => void
  // Bumped to replay the animations in the live preview; never persisted.
  animationsReplayKey: number
  replayAnimations: () => void
  setCustomThemeColor: (variable: string, color: string) => void
  setCustomThemeColors: (colors: Record<string, string>) => void
  resetCustomThemeColors: () => void
  setPreviewUrl: (url: string | null) => void
  reorderPlugins: (newOrder: string[]) => void
  reset: () => void
  resetForEdit: (svgId: string) => void
  validateStep: (step: number) => boolean
  loadFromTemplate: (template: any) => void
  loadFromPreview: (request: PreviewRequest) => void
  /** A new card with these plugins on it, each with its starter sections. */
  startWith: (plugins: string[]) => void
  /** The card as it was left without being saved (lib/unsaved.ts), over the one loaded. */
  resume: (card: Partial<WizardState>) => void
}

/**
 * Gera plugins inicial dinamicamente de PLUGINS_METADATA
 * Usa defaults da metadata de cada plugin
 * NENHUM plugin é ativado por padrão - usuário escolhe
 */
function generateInitialPlugins(userDefaults?: Record<string, any>): Record<string, PluginConfig> {
  const plugins: Record<string, PluginConfig> = {}
  Object.keys(PLUGINS_METADATA as Record<string, any>).forEach((pluginName) => {
    // Todos os plugins começam desativados
    plugins[pluginName] = applyPluginDefaults(
      pluginName,
      {
        enabled: false,
        sections: [],
      },
      userDefaults
    )
  })
  return plugins
}

/**
 * Gera plugins inicial para modo de edição - nenhum plugin ativado por padrão
 */
function generateInitialPluginsForEdit(): Record<string, PluginConfig> {
  const plugins: Record<string, PluginConfig> = {}
  Object.keys(PLUGINS_METADATA as Record<string, any>).forEach((pluginName) => {
    plugins[pluginName] = applyPluginDefaults(pluginName, {
      enabled: false,
      sections: [],
    })
  })
  return plugins
}

/**
 * Generates initial pluginsOrder dynamically from PLUGINS_METADATA
 */
function generateInitialPluginsOrder(): string[] {
  return getEnabledPlugins()
}

const initialState = {
  editingSvgId: null as string | null,
  name: "",
  slug: "",
  useProfileConfig: false,
  plugins: generateInitialPlugins(),
  pluginsOrder: generateInitialPluginsOrder(),
  style: "default" as const,
  size: "half" as const,
  theme: "default",
  hideTerminalEmojis: false,
  // Header do terminal escondido por padrao — o chrome "weeb@profile:~" e opt-in.
  hideTerminalHeader: true,
  hideTerminalCommand: false,
  fontFamily: "poppins",
  terminalHeaderText: "",
  animations: false,
  animationsReplayKey: 0,
  customCss: "",
  customThemeColors: {},
  colorMode: "fixed" as const,
  previewUrl: null,
  pluginsHaveMissingEssentialConfigs: false,
  currentStep: 1,
  isValid: {
    step1: false, // Plugins - precisa ter pelo menos um plugin habilitado
    step2: false,
    step3: false,
    step4: false,
  },
}

/**
 * Migrates old plugin config format to new format with sectionConfigs
 */
function migratePluginConfig(pluginConfig: any): PluginConfig {
  // If already in new format, return as is
  if (pluginConfig.sectionConfigs !== undefined && pluginConfig.fields !== undefined) {
    return pluginConfig as PluginConfig
  }

  // Migrate from old format (flat structure) to new format
  const sectionConfigs: Record<string, Record<string, unknown>> = {}
  const fields: Record<string, unknown> = {}

  // Extract section-specific configs (keys that include sectionId)
  const sectionIds = pluginConfig.sections || []
  const allKeys = Object.keys(pluginConfig)

  for (const key of allKeys) {
    // Skip standard fields
    if (["enabled", "username", "sections"].includes(key)) {
      continue
    }

    // Try to match key to a section
    let matched = false
    for (const sectionId of sectionIds) {
      if (key.includes(sectionId) || key.startsWith(sectionId.split("_")[0])) {
        if (!sectionConfigs[sectionId]) {
          sectionConfigs[sectionId] = {}
        }
        sectionConfigs[sectionId][key] = pluginConfig[key]
        matched = true
        break
      }
    }

    // If not matched to a section, put in fields
    if (!matched) {
      fields[key] = pluginConfig[key]
    }
  }

  return {
    enabled: pluginConfig.enabled ?? false,
    username: pluginConfig.username,
    sections: pluginConfig.sections || [],
    sectionConfigs,
    fields,
  }
}

/** A draft from before the account's keys left the card can still have one typed in it. */
function withoutAccountKeys(draft: WizardState): WizardState {
  const plugins = Object.entries(draft.plugins ?? {}).map(([name, plugin]) => {
    const keys = accountKeys(getPluginMetadata(name))
    const kept = (values: object | undefined) =>
      Object.fromEntries(Object.entries(values ?? {}).filter(([key]) => !keys.includes(key)))
    return [name, { ...kept(plugin), fields: kept(plugin?.fields) }]
  })
  return { ...draft, plugins: Object.fromEntries(plugins) }
}

/**
 * Ensures all plugins from metadata are initialized in the state
 * This is important when loading from localStorage - new plugins may not exist
 * Also migrates old plugin config format to new format
 */
function ensureAllPlugins(plugins: Record<string, any>): Record<string, PluginConfig> {
  const allPlugins: Record<string, PluginConfig> = {}

  // Migrate existing plugins
  Object.keys(plugins).forEach((pluginName) => {
    allPlugins[pluginName] = migratePluginConfig(plugins[pluginName])
  })

  // Add any missing plugins from metadata (apenas habilitados)
  getEnabledPlugins().forEach((pluginName) => {
    if (!allPlugins[pluginName]) {
      allPlugins[pluginName] = applyPluginDefaults(pluginName, {})
    }
  })

  return allPlugins
}

export const useWizardStore = create<WizardState>()(
  persist(
    (set, get) => ({
      ...initialState,
      // Ensure all plugins are initialized on store creation
      plugins: ensureAllPlugins(initialState.plugins),

      setStep: (step) => {
        const isValid = get().validateStep(step - 1)
        if (isValid || step === 1) {
          set({ currentStep: step })
        }
      },

      setBasicInfo: (name, slug, useProfileConfig = false) => {
        const isValid = name.length > 0 && slug.length > 0 && /^[a-z0-9-_]+$/.test(slug)
        set({
          name,
          slug,
          useProfileConfig,
          isValid: {
            ...get().isValid,
            step1: isValid,
          },
        })
      },

      setPluginConfig: (plugin, config) => {
        const currentConfig = get().plugins[plugin] || {}
        // Apply defaults only for missing fields, preserving existing values
        const defaults = applyPluginDefaults(plugin, {}, undefined)

        // Merge preserving existing values: defaults -> currentConfig -> config
        // This ensures we don't reset enabled/sections unless explicitly set
        const newConfig = {
          ...defaults,
          ...currentConfig,
          ...config,
          // Preserve sections unless explicitly clearing or disabling
          sections:
            config.sections !== undefined
              ? config.sections
              : currentConfig.sections !== undefined
                ? currentConfig.sections
                : defaults.sections || [],
          // Preserve enabled unless explicitly set
          enabled:
            config.enabled !== undefined
              ? config.enabled
              : currentConfig.enabled !== undefined
                ? currentConfig.enabled
                : (defaults.enabled ?? false),
        }

        // Se plugin está sendo desligado, limpar todas as sections
        if (config.enabled === false || (!config.enabled && newConfig.enabled === false)) {
          newConfig.sections = []
        }

        set({
          plugins: {
            ...get().plugins,
            [plugin]: newConfig,
          },
        })
        get().validateStep(1) // Step 1: Plugins
      },

      togglePlugin: (plugin) => {
        const state = get()
        let current = state.plugins[plugin]

        // If plugin doesn't exist, initialize it
        if (!current) {
          current = applyPluginDefaults(plugin, {})
          state.setPluginConfig(plugin, current)
        }

        const newEnabled = !current.enabled

        // Sempre começar sem sections - o usuário deve escolher quais quer ativar
        let newSections: string[] = []
        if (newEnabled) {
          // Manter sections existentes se o plugin já estava configurado antes
          newSections = current.sections || []
        }

        get().setPluginConfig(plugin, {
          enabled: newEnabled,
          sections: newSections,
        })

        // Se está ativando, mover para o topo da lista
        if (newEnabled) {
          const currentOrder = state.pluginsOrder || []
          const newOrder = [plugin, ...currentOrder.filter((p) => p !== plugin)]
          set({ pluginsOrder: newOrder })
        }
      },

      setPluginSections: (plugin, sections) => {
        get().setPluginConfig(plugin, { sections })
        get().validateStep(1) // Step 1: Plugins
      },

      setPluginRequiredField: (plugin, field, value) => {
        get().setPluginConfig(plugin, { [field]: value })
        get().validateStep(1) // Step 1: Plugins
      },

      setSectionConfig: (plugin, sectionId, config) => {
        const current = get().plugins[plugin] || applyPluginDefaults(plugin, {})
        const currentSection = current.sectionConfigs?.[sectionId] || {}

        get().setPluginConfig(plugin, {
          sectionConfigs: {
            ...(current.sectionConfigs || {}),
            [sectionId]: { ...currentSection, ...config },
          },
        })
      },

      setStyle: (style) => {
        set({ style })
      },

      setSize: (size) => {
        set({ size })
      },

      setTheme: (theme: string) => {
        set({ theme })
      },

      setCustomCss: (css) => {
        set({ customCss: css })
      },

      setHideTerminalEmojis: (hide) => {
        set({ hideTerminalEmojis: hide })
      },

      setHideTerminalHeader: (hide) => {
        set({ hideTerminalHeader: hide })
      },

      setHideTerminalCommand: (hide) => {
        set({ hideTerminalCommand: hide })
      },

      setFontFamily: (fontFamily) => {
        set({ fontFamily })
      },

      setColorMode: (colorMode) => {
        set({ colorMode })
      },

      setTerminalHeaderText: (text) => {
        set({ terminalHeaderText: text })
      },

      setAnimations: (animations) => {
        set({ animations })
      },

      replayAnimations: () => {
        set((state) => ({ animationsReplayKey: state.animationsReplayKey + 1 }))
      },

      setCustomThemeColor: (variable, color) => {
        set((state) => ({
          customThemeColors: {
            ...state.customThemeColors,
            [variable]: color,
          },
        }))
      },
      setCustomThemeColors: (colors) => {
        set({ customThemeColors: colors })
      },
      resetCustomThemeColors: () => {
        set({ customThemeColors: {} })
      },

      setPreviewUrl: (url) => {
        set({ previewUrl: url })
      },

      reorderPlugins: (newOrder) => {
        set({ pluginsOrder: newOrder })
      },

      setPluginsHaveMissingEssentialConfigs: (value) => {
        const current = get().pluginsHaveMissingEssentialConfigs
        if (current !== value) {
          set({ pluginsHaveMissingEssentialConfigs: value })
          // Validate step asynchronously to avoid infinite loops
          setTimeout(() => {
            get().validateStep(1) // Step 1: Plugins // Step 2 é Plugins agora
          }, 0)
        }
      },

      reset: () => {
        set({
          ...initialState,
          plugins: generateInitialPlugins(),
          pluginsOrder: generateInitialPluginsOrder(),
        })
      },

      resetForEdit: (svgId) => {
        set({
          ...initialState,
          editingSvgId: svgId,
          plugins: generateInitialPluginsForEdit(),
          pluginsOrder: [],
        })
      },

      validateStep: (step) => {
        const state = get()
        let isValid = false

        switch (step) {
          case 1: {
            // Step 1: Plugins
            const entries = Object.entries(state.plugins).filter(([, p]) => p.enabled) as [string, PluginConfig][]
            if (entries.length === 0) {
              isValid = false
              break
            }

            isValid =
              entries.every(([name, cfg]) => {
                const meta = getPluginMetadata(name)
                if (!meta) return true

                // precisa pelo menos 1 seção
                if (cfg.sections.length === 0) return false

                // requiredFields (ex: "username", "personality_url", etc)
                const requiredOk = meta.requiredFields.every((field: string) => {
                  const value = cfg[field as keyof PluginConfig]
                  if (typeof value === "string") return !!value.trim()
                  return !!value
                })

                return requiredOk
              }) && !state.pluginsHaveMissingEssentialConfigs
            break
          }
          case 2:
            // Step 2: Style - sempre válido, opções têm defaults
            isValid = true
            break
          case 3:
            // Step 3: Preview - válido se step1 e step2 válidos
            isValid = state.isValid.step1 && state.isValid.step2
            break
        }

        // Atualizar isValid baseado no step
        const newIsValid = { ...state.isValid }
        if (step === 1) newIsValid.step1 = isValid
        if (step === 2) newIsValid.step2 = isValid
        if (step === 3) newIsValid.step3 = isValid
        set({ isValid: newIsValid })

        return isValid
      },

      loadFromTemplate: (template) => {
        try {
          // Reset to initial state first
          get().reset()

          // Only the layout: the author's username, repositories and anything else
          // they typed stay behind, so the wizard opens like a fresh one with the
          // template's plugins, sections and options turned on. The API already strips
          // these for anyone but the author; this covers the author's own templates.
          const layout = templateLayout(template.pluginsConfig)
          const ui = templateUiLayout(template.uiConfig)

          set({
            style: template.style === "terminal" ? "terminal" : "default",
            size: template.size === "full" ? "full" : "half",
            theme: template.theme || "default",
            customCss: template.customCss || "",
            hideTerminalEmojis: ui.hideTerminalEmojis ?? false,
            hideTerminalHeader: ui.hideTerminalHeader ?? true,
            hideTerminalCommand: ui.hideTerminalCommand ?? false,
            fontFamily: ui.fontFamily || "poppins",
            animations: ui.animations === true,
            colorMode: ui.colorMode === "auto" ? "auto" : "fixed",
            customThemeColors: ui.customThemeColors ?? {},
          })

          // The saved order is a preference; which plugins the template enables decides.
          const savedOrder: string[] = Array.isArray(template.pluginsOrder)
            ? template.pluginsOrder
            : String(template.pluginsOrder || "")
                .split(",")
                .map((name: string) => name.trim())
                .filter(Boolean)
          const enabledInTemplate = Object.keys(layout).filter((name) => layout[name].enabled)
          const pluginsOrder = [
            ...savedOrder.filter((name) => enabledInTemplate.includes(name)),
            ...enabledInTemplate.filter((name) => !savedOrder.includes(name)),
          ]

          const updatedPlugins = { ...get().plugins }
          for (const pluginName of pluginsOrder) {
            const { enabled, sections, sectionConfigs } = layout[pluginName]
            updatedPlugins[pluginName] = { ...updatedPlugins[pluginName], enabled, sections, sectionConfigs }
          }

          set({ plugins: updatedPlugins, pluginsOrder })

          // Validate steps
          get().validateStep(1)
          get().validateStep(2)
        } catch (error) {
          console.error("Error loading template:", error)
        }
      },

      // The card a visitor built on the landing page before signing up. Its layout loads
      // like any template's; its username is the visitor's own, which loadFromTemplate
      // drops from every template on purpose, so it is set back here.
      loadFromPreview: (request) => {
        get().loadFromTemplate(previewToTemplate(request))
        if (PREVIEW_PLUGINS[request.plugin].field === "username") {
          get().setPluginRequiredField(request.plugin, "username", request.username)
        }
      },

      startWith: (names) => {
        get().reset()
        const plugins = { ...get().plugins }
        for (const name of names) {
          plugins[name] = applyPluginDefaults(name, { enabled: true, sections: starterSections(name) })
        }
        set({ plugins, pluginsOrder: [...names] })
      },

      resume: (card) => {
        set({ ...card, plugins: { ...generateInitialPluginsForEdit(), ...card.plugins } })
        get().validateStep(1)
      },
    }),
    {
      name: "wizard-storage",
      // 1: a draft carries no account key (see accountKeys). Zustand writes the result back.
      version: 1,
      migrate: (draft) => withoutAccountKeys(draft as WizardState),
      partialize: (state) => ({
        editingSvgId: state.editingSvgId,
        name: state.name,
        slug: state.slug,
        plugins: state.plugins,
        pluginsOrder: state.pluginsOrder,
        style: state.style,
        size: state.size,
        theme: state.theme,
        hideTerminalEmojis: state.hideTerminalEmojis,
        hideTerminalHeader: state.hideTerminalHeader,
        hideTerminalCommand: state.hideTerminalCommand,
        fontFamily: state.fontFamily,
        terminalHeaderText: state.terminalHeaderText,
        animations: state.animations,
        customCss: state.customCss,
        customThemeColors: state.customThemeColors,
        colorMode: state.colorMode,
        previewUrl: state.previewUrl,
      }),
      // Prevent excessive synchronization that can cause refresh
      skipHydration: false,
      // Use custom storage to avoid synchronization issues
      storage: {
        getItem: (name) => {
          try {
            const str = localStorage.getItem(name)
            return str ? JSON.parse(str) : null
          } catch {
            return null
          }
        },
        setItem: (name, value) => {
          try {
            localStorage.setItem(name, JSON.stringify(value))
          } catch {
            // Ignore storage errors
          }
        },
        removeItem: (name) => {
          try {
            localStorage.removeItem(name)
          } catch {
            // Ignore storage errors
          }
        },
      },
      onRehydrateStorage: () => (state) => {
        // Ensure all plugins from metadata are initialized after rehydration
        // This handles cases where new plugins were added but localStorage doesn't have them
        // IMPORTANT: Only add missing plugins, never reset existing ones
        if (state && state.plugins) {
          // Only add missing plugins, preserve existing ones completely
          const hasMissingPlugins = getEnabledPlugins().some((pluginName) => !state.plugins[pluginName])

          if (hasMissingPlugins) {
            // Only add missing plugins, don't touch existing ones
            const updatedPlugins = { ...state.plugins }
            getEnabledPlugins().forEach((pluginName) => {
              if (!updatedPlugins[pluginName]) {
                updatedPlugins[pluginName] = applyPluginDefaults(pluginName, {})
              }
            })
            state.plugins = updatedPlugins

            // Merge pluginsOrder to include new plugins while preserving order
            const existingOrder = state.pluginsOrder || []
            const allPluginsOrder = generateInitialPluginsOrder()
            const newPlugins = allPluginsOrder.filter((p) => !existingOrder.includes(p))
            state.pluginsOrder = [...existingOrder, ...newPlugins]
          }
        }
      },
    }
  )
)
