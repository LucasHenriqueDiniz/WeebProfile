// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import i18n from "i18next"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { usePluginWorkspace } from "./usePluginWorkspace"
import { useRepositoryWizardController } from "./useRepositoryWizardController"

/** What the wizards send and say on save, when something changed since the handler was made. */

const { toast, create } = vi.hoisted(() => ({ toast: vi.fn(), create: vi.fn() }))

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }))
vi.mock("@/src/compat/next-navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/useProfileConfig", () => ({ useProfileConfig: () => ({ profile: null, essentialConfigs: {} }) }))
vi.mock("@/lib/api/client", () => ({ profileApi: { updateEssentialConfig: async () => {} } }))
vi.mock("@/lib/api", () => ({
  ApiException: class extends Error {},
  svgApi: { create, generate: async () => ({ success: false }) },
}))

let root: Root

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.clearAllMocks()
  create.mockResolvedValue({ svg: { id: "svg_1" } })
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

describe("saving a plugin key", () => {
  it("names the field as the screen does, in the language of the moment", async () => {
    const workspace = await mount(usePluginWorkspace)
    // PluginCard's memo keeps the handler it got first.
    const { handleEssentialConfigSave } = workspace()
    await act(async () => handleEssentialConfigSave("github", "pat", "a-token"))
    expect(toast).toHaveBeenLastCalledWith({
      title: "Setting saved",
      description: expect.stringMatching(/token was updated\.$/i),
    })
    await act(async () => void (await i18n.changeLanguage("es")))
    await act(async () => handleEssentialConfigSave("github", "pat", "a-token"))
    expect(toast).toHaveBeenLastCalledWith(expect.objectContaining({ title: "Configuración guardada" }))
  })
})
