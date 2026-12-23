// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import i18n from "i18next"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { useWizardStore } from "@/stores/wizard-store"
import { usePluginWorkspace } from "./usePluginWorkspace"
import { useRepositoryWizardController } from "./useRepositoryWizardController"
import { useWizardController } from "./useWizardController"

/** What the wizards send and say on save, when something changed since the handler was made. */

const { toast, create, saveKey } = vi.hoisted(() => ({ toast: vi.fn(), create: vi.fn(), saveKey: vi.fn() }))

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }))
vi.mock("@/src/compat/next-navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/useProfileConfig", () => ({ useProfileConfig: () => ({ profile: null, essentialConfigs: {} }) }))
vi.mock("@/lib/api/client", () => ({ profileApi: { updateEssentialConfig: saveKey } }))
vi.mock("@/lib/api", () => ({
  ApiException: class extends Error {},
  svgApi: { create, generate: async () => ({ success: false }) },
  profileApi: { get: async () => ({ profile: null }) },
}))

/** GET /api/secrets/presence for an account that has a GitHub token, or none. */
const presence = (saved: boolean) =>
  Response.json({
    presence: { github: { pat: { exists: saved } }, github_repo: { pat: { exists: saved } } },
    missingSecrets: saved
      ? []
      : ["github", "github_repo"].map((pluginName) => ({
          pluginName,
          missingKeys: [{ key: "pat", label: "GitHub Classic Token" }],
        })),
  })

let root: Root

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.clearAllMocks()
  create.mockResolvedValue({ svg: { id: "svg_1" } })
  saveKey.mockResolvedValue({ success: true })
  vi.stubGlobal("fetch", async () => presence(saveKey.mock.calls.length > 0))
  useWizardBootstrapStore.getState().reset()
  await setUpEnglish()
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
})

/** Mounts the hook and returns a way to read what its last render returned. */
async function mount<T>(useHook: () => T): Promise<() => T> {
  let latest: T
  function Host() {
    latest = useHook()
    return null
  }
  await act(async () => root.render(<Host />))
  return () => latest
}

describe("saving a repository card", () => {
  it("sends the theme and the section picked after the repository", async () => {
    vi.stubGlobal("fetch", async () => presence(true))
    const wizard = await mount(() => useRepositoryWizardController())
    await act(async () => useRepositoryWizardStore.getState().setOwnerRepo("owner", "repo"))
    await act(async () => {
      useRepositoryWizardStore.getState().setTheme("dracula")
      useRepositoryWizardStore.getState().selectSection("stats")
    })
    await act(async () => wizard().footerProps.onFinish())
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        theme: "dracula",
        pluginsConfig: { github_repo: expect.objectContaining({ sections: ["stats"] }) },
      })
    )
  })
})

describe("saving a card before the list of saved keys arrives", () => {
  let answer: (_: Response) => void
  beforeEach(() => void vi.stubGlobal("fetch", () => new Promise<Response>((resolve) => (answer = resolve))))

  const wizards = {
    repository: async () => {
      const wizard = await mount(() => useRepositoryWizardController())
      await act(async () => useRepositoryWizardStore.getState().setOwnerRepo("owner", "repo"))
      return wizard
    },
    profile: async () => {
      const wizard = await mount(() => useWizardController())
      const github = { enabled: true, username: "someone", sections: ["profile"], sectionConfigs: {} }
      await act(async () =>
        useWizardStore.getState().loadFromTemplate({ pluginsOrder: ["github"], pluginsConfig: { github } })
      )
      await act(async () => useWizardStore.getState().setPluginRequiredField("github", "username", "someone"))
      return wizard
    },
  }

  it.each(["repository", "profile"] as const)("waits to know whether the %s card lacks one", async (kind) => {
    const wizard = await wizards[kind]()
    let save: Promise<unknown> = Promise.resolve()
    await act(async () => void (save = wizard().handleFinish()))
    expect(create).not.toHaveBeenCalled()

    await act(async () => {
      answer(presence(false))
      await save
    })
    expect(create).not.toHaveBeenCalled()
    expect(toast).toHaveBeenLastCalledWith(expect.objectContaining({ variant: "destructive" }))
    expect(wizard().footerProps.isSaving).toBe(false)
  })

  it.each(["repository", "profile"] as const)("saves the %s card once it is known to lack none", async (kind) => {
    const wizard = await wizards[kind]()
    let save: Promise<unknown> = Promise.resolve()
    await act(async () => void (save = wizard().handleFinish()))
    await act(async () => {
      answer(presence(true))
      await save
    })
    expect(create).toHaveBeenCalledTimes(1)
  })
})

describe("saving a plugin key", () => {
  it("names the field as the screen does, in the language of the moment", async () => {
    const workspace = await mount(usePluginWorkspace)
    // The same handler for both, as in a save under way when the language changes.
    const { handleEssentialConfigSave } = workspace()
    await act(async () => handleEssentialConfigSave("github", "pat", "a-token"))
    expect(toast).toHaveBeenLastCalledWith({
      title: "Setting saved",
      description: expect.stringMatching(/token was updated\.$/i),
    })
    await act(async () => void (await i18n.changeLanguage("es")))
    await act(async () => workspace().handleUnlockConfig("github", "pat"))
    await act(async () => workspace().confirmUnlock())
    await act(async () => workspace().handleEssentialConfigSave("github", "pat", "a-token"))
    expect(toast).toHaveBeenLastCalledWith(expect.objectContaining({ title: "Configuración guardada" }))
  })

  it("frees the repository card, which reads the same token", async () => {
    await useWizardBootstrapStore.getState().bootstrap()
    const both = await mount(() => ({ workspace: usePluginWorkspace(), repository: useRepositoryWizardController() }))
    expect(both().repository.footerProps.hasMissingEssential).toBe(true)
    await act(async () => both().workspace.handleEssentialConfigSave("github", "pat", "a-token"))
    expect(both().repository.footerProps.hasMissingEssential).toBe(false)
  })

  it("frees the repository card also when the list cannot be read again", async () => {
    await useWizardBootstrapStore.getState().bootstrap()
    const both = await mount(() => ({ workspace: usePluginWorkspace(), repository: useRepositoryWizardController() }))
    vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }))
    await act(async () => void (await both().workspace.handleEssentialConfigSave("github", "pat", "a-token")))
    expect(both().repository.footerProps.hasMissingEssential).toBe(false)
  })

  it("does not replace a saved key while the list of saved keys is on its way", async () => {
    let answer = (_: Response) => {}
    vi.stubGlobal("fetch", () => new Promise<Response>((resolve) => (answer = resolve)))
    const workspace = await mount(usePluginWorkspace)
    let save: Promise<unknown> = Promise.resolve()
    await act(async () => void (save = workspace().handleEssentialConfigSave("github", "pat", "a-token")))
    await act(async () => {
      answer(presence(true))
      await save
    })
    expect(saveKey).not.toHaveBeenCalled()
    expect(toast).toHaveBeenLastCalledWith(expect.objectContaining({ title: "Field locked" }))
  })
})

describe("typing a plugin key", () => {
  it("leaves the card, and its draft, without it", async () => {
    const workspace = await mount(usePluginWorkspace)
    await act(async () => workspace().handleEssentialConfigChange("github", "pat", "a-token"))
    expect(workspace().typedKeys).toEqual({ "github.pat": "a-token" })
    expect(JSON.stringify(useWizardStore.getState().plugins)).not.toContain("a-token")
    expect(JSON.stringify({ ...localStorage })).not.toContain("a-token")
  })

  it("empties the field once saved, for the next key typed in it", async () => {
    const workspace = await mount(usePluginWorkspace)
    await act(async () => workspace().handleEssentialConfigChange("github", "pat", "a-token"))
    await act(async () => void (await workspace().handleEssentialConfigSave("github", "pat", "a-token")))
    expect(workspace().typedKeys).toEqual({})
  })

  it("keeps what was typed when it could not be saved", async () => {
    saveKey.mockRejectedValue(new Error("offline"))
    const workspace = await mount(usePluginWorkspace)
    await act(async () => workspace().handleEssentialConfigChange("github", "pat", "a-token"))
    await act(async () => void (await workspace().handleEssentialConfigSave("github", "pat", "a-token")))
    expect(workspace().typedKeys).toEqual({ "github.pat": "a-token" })
  })

  it("reaches the card for a key that is one of its fields too: Last.fm's username", async () => {
    const workspace = await mount(usePluginWorkspace)
    await act(async () => workspace().handleEssentialConfigChange("lastfm", "username", "someone"))
    expect(useWizardStore.getState().plugins.lastfm?.username).toBe("someone")
  })
})
