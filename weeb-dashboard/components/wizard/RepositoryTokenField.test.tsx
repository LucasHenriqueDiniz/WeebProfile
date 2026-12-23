// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import i18n from "i18next"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { RepositoryConfigPanel } from "./RepositoryConfigPanel"
import { useRepositoryWizardController } from "./useRepositoryWizardController"
import { WizardFooter } from "./WizardFooter"

/** The panel and the save button of the repository editor, over a faked server. */

type Key = { exists: boolean; shared?: boolean }
const { server, saveKey } = vi.hoisted(() => {
  /** What GET /api/secrets/presence says of each plugin's token. */
  const server = { github: { exists: false } as Key, github_repo: { exists: false } as Key }
  return { server, saveKey: vi.fn() }
})

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock("@/src/compat/next-navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/lib/api/client", () => ({ profileApi: { updateEssentialConfig: saveKey } }))
vi.mock("@/lib/api", () => ({
  ApiException: class extends Error {},
  svgApi: {},
  profileApi: { get: async () => ({ profile: null }) },
}))

const LABEL = { en: "GitHub Classic Token", pt: "Token Clássico GitHub", es: "Token Clásico de GitHub" }

let root: Root

function Editor() {
  const { footerProps } = useRepositoryWizardController()
  return (
    <>
      <RepositoryConfigPanel />
      <WizardFooter {...footerProps} />
    </>
  )
}

async function open(language: keyof typeof LABEL = "en") {
  await i18n.changeLanguage(language)
  await act(async () => root.render(<Editor />))
  await act(async () => useWizardBootstrapStore.getState().bootstrap())
}

const button = (name: string) =>
  [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === name || b.textContent === name)!
const field = (label = LABEL.en) => document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!
const click = (name: string) => act(async () => button(name).click())
async function type(value: string) {
  await act(async () => {
    // React tracks the value itself: the prototype's setter is the one it listens after.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field(), value)
    field().dispatchEvent(new Event("input", { bubbles: true }))
  })
}

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }) // prettier-ignore
  vi.stubGlobal("fetch", async () =>
    Response.json({
      presence: { github: { pat: server.github }, github_repo: { pat: server.github_repo } },
      missingSecrets: (["github", "github_repo"] as const)
        .filter((pluginName) => !server[pluginName].exists)
        .map((pluginName) => ({ pluginName, missingKeys: [{ key: "pat", label: "GitHub Classic Token" }] })),
    })
  )
  server.github = { exists: false }
  server.github_repo = { exists: false }
  saveKey.mockReset().mockImplementation(async (plugin: "github" | "github_repo") => {
    server[plugin] = { exists: true }
    if (plugin === "github") server.github_repo = { exists: true, shared: true }
  })
  useWizardBootstrapStore.getState().reset()
  useRepositoryWizardStore.getState().reset()
  useRepositoryWizardStore.getState().setOwnerRepo("owner", "repo")
  await setUpEnglish()
  for (const language of ["en", "pt", "es"]) {
    for (const plugin of ["github", "github_repo"]) {
      const texts = await import(`../../messages/plugins/${plugin}/${language}.json`)
      i18n.addResourceBundle(language, "translation", { plugins: { [plugin]: texts.default } }, true, true)
    }
  }
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ""
  vi.unstubAllGlobals()
})

describe("a repository card without a GitHub token", () => {
  it.each(["en", "pt", "es"] as const)("asks for it in the panel, and the button says so, in %s", async (language) => {
    await open(language)
    expect(field(LABEL[language])).not.toBeNull()

    const save = button(i18n.t("wizard.footer.createSvg"))
    expect(save.disabled).toBe(true)
    await act(async () => save.parentElement!.dispatchEvent(new FocusEvent("focusin", { bubbles: true })))
    expect(document.querySelector("[role=tooltip]")?.textContent).toContain(`GitHub: ${LABEL[language]}`)
    expect(document.body.textContent).not.toContain("github_repo")
  })

  it("can be saved once the token is, which goes where the GitHub plugin keeps it", async () => {
    await open()
    await type("ghp_typed")
    await click(`Save ${LABEL.en}`)
    expect(saveKey.mock.calls).toEqual([["github", "pat", "ghp_typed"]])
    expect(field().disabled).toBe(true)
    expect(field().value).not.toContain("ghp_")
    // The tick and the padlock share a corner of the field: one at a time.
    expect(field().parentElement!.querySelectorAll("svg")).toHaveLength(1)
    expect(button("Create SVG").disabled).toBe(false)
  })
})

describe("a repository card without a repository", () => {
  it("asks for it on the button, not for a plugin", async () => {
    server.github = { exists: true }
    server.github_repo = { exists: true, shared: true }
    useRepositoryWizardStore.getState().reset()
    await open()
    await act(async () =>
      button("Create SVG").parentElement!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }))
    )
    expect(document.querySelector("[role=tooltip]")?.textContent).toContain("Enter a repository")
  })
})

describe("a repository card with a token saved", () => {
  it("replaces it only through the unlock dialog, and locks again", async () => {
    server.github = { exists: true }
    server.github_repo = { exists: true, shared: true }
    await open()
    expect(field().disabled).toBe(true)

    await click(`Unlock ${LABEL.en}`)
    expect(field().disabled).toBe(true)
    await click("Unlock and change")
    await type("ghp_new")
    await click(`Save ${LABEL.en}`)
    expect(saveKey.mock.calls).toEqual([["github", "pat", "ghp_new"]])
    expect(field().disabled).toBe(true)
  })

  it("replaces the one saved for repository cards alone, which they read first", async () => {
    server.github = { exists: true }
    server.github_repo = { exists: true }
    await open()
    await click(`Unlock ${LABEL.en}`)
    await click("Unlock and change")
    await type("ghp_new")
    await click(`Save ${LABEL.en}`)
    expect(saveKey.mock.calls).toEqual([["github_repo", "pat", "ghp_new"]])
  })

  it("does not save next to that one while the list of saved keys is on its way", async () => {
    server.github_repo = { exists: true }
    const list = globalThis.fetch
    let arrive = () => {}
    const onItsWay = new Promise<void>((resolve) => (arrive = resolve))
    vi.stubGlobal("fetch", async (url: string) => onItsWay.then(() => list(url)))
    await act(async () => root.render(<Editor />))
    await type("ghp_new")
    await click(`Save ${LABEL.en}`)
    await act(async () => arrive())
    expect(saveKey).not.toHaveBeenCalled()
    expect(field().disabled).toBe(true)
  })
})
