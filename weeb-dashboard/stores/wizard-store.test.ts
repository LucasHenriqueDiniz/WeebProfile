import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useWizardStore } from "./wizard-store"
import { selectHasResumableDraft } from "./wizard-selectors"
import { PREVIEW_PLUGINS, type PreviewPluginId, type PreviewRequest } from "@/lib/preview/public-preview"

const previews: PreviewRequest[] = (Object.keys(PREVIEW_PLUGINS) as PreviewPluginId[]).map((plugin) => ({
  plugin,
  style: "terminal",
  size: "full",
  theme: "default",
  username: PREVIEW_PLUGINS[plugin].field === "username" ? "visitor" : "76561197960287930",
}))

const plugin = (name: string) => useWizardStore.getState().plugins[name] as unknown as Record<string, unknown>

beforeEach(() => {
  useWizardStore.getState().reset()
})

describe("loadFromPreview", () => {
  // loadFromTemplate drops whatever was typed into a template, the username included,
  // so the card a visitor previewed reached the wizard with an empty field.
  it.each(previews)("opens the wizard on the $plugin card the visitor previewed", (request) => {
    useWizardStore.getState().loadFromPreview(request)
    const state = useWizardStore.getState()

    expect(state.pluginsOrder).toEqual([request.plugin])
    expect(state.style).toBe("terminal")
    expect(plugin(request.plugin)).toMatchObject({
      enabled: true,
      sections: [...PREVIEW_PLUGINS[request.plugin].sections],
    })
    // A Steam id belongs in the profile, never in the plugin config.
    expect(plugin(request.plugin).username).toBe(
      PREVIEW_PLUGINS[request.plugin].field === "username" ? "visitor" : undefined
    )
  })
})

describe("loadFromTemplate", () => {
  it("still leaves an author's username behind", () => {
    useWizardStore.getState().loadFromTemplate({
      pluginsOrder: ["github"],
      pluginsConfig: { github: { enabled: true, sections: ["profile"], username: "author" } },
    })

    expect(plugin("github")).toMatchObject({ enabled: true, sections: ["profile"] })
    expect(plugin("github").username).toBeUndefined()
  })
})

describe("selectHasResumableDraft", () => {
  // Editing a saved card loads it into the same persisted store the "new card" page
  // reads its draft from. /dashboard/new/profile then offered to "continue" the card
  // being edited, and continuing created a copy of it.
  it("is not the card that was being edited", () => {
    useWizardStore.getState().resetForEdit("svg-1")
    useWizardStore.getState().togglePlugin("github")

    expect(selectHasResumableDraft(useWizardStore.getState())).toBe(false)
  })

  it("is a new card with a plugin turned on", () => {
    useWizardStore.getState().togglePlugin("github")

    expect(selectHasResumableDraft(useWizardStore.getState())).toBe(true)
  })

  it("is nothing right after a reset", () => {
    useWizardStore.getState().resetForEdit("svg-1")
    useWizardStore.getState().reset()

    expect(useWizardStore.getState().editingSvgId).toBeNull()
    expect(selectHasResumableDraft(useWizardStore.getState())).toBe(false)
  })
})

describe("a draft from before the account's keys left the card", () => {
  afterEach(() => void vi.unstubAllGlobals())

  it("loses them, in the browser too, and nothing else", async () => {
    const draft = {
      name: "My card",
      plugins: {
        github: { enabled: true, username: "someone", sections: ["profile"], sectionConfigs: {}, pat: "a-token" },
        lastfm: { enabled: false, username: "listener", sections: [], fields: { apiKey: "a-token" } },
      },
    }
    const saved = new Map([["wizard-storage", JSON.stringify({ state: draft, version: 0 })]])
    vi.stubGlobal("localStorage", {
      getItem: (name: string) => saved.get(name) ?? null,
      setItem: (name: string, value: string) => void saved.set(name, value),
      removeItem: (name: string) => void saved.delete(name),
    })
    await useWizardStore.persist.rehydrate()

    expect(useWizardStore.getState().name).toBe("My card")
    expect(plugin("github")).toMatchObject({ enabled: true, username: "someone", sections: ["profile"] })
    expect(plugin("lastfm").username).toBe("listener")
    expect(JSON.stringify(useWizardStore.getState().plugins)).not.toContain("a-token")
    expect(saved.get("wizard-storage")).toContain("My card")
    expect(saved.get("wizard-storage")).not.toContain("a-token")
  })
})
