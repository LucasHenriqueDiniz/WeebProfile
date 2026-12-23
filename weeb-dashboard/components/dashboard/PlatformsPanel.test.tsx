// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { PlatformsPanel } from "./PlatformsPanel"

/** The keys the fake server has. */
const { server } = vi.hoisted(() => ({ server: { saved: true } }))

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock("@/lib/api", () => ({ profileApi: { get: async () => ({ profile: null }) } }))
vi.mock("@/lib/api/client", () => ({
  svgApi: { list: async () => ({ svgs: [] }) },
  secretsApi: {
    list: async () => ({
      secrets: server.saved ? [{ plugin: "github", key: "pat", updatedAt: "2026-12-01T12:00:00.000Z" }] : [],
    }),
    remove: async () => void (server.saved = false),
  },
}))

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("fetch", async () =>
    Response.json({
      presence: { github: { pat: { exists: server.saved } } },
      missingSecrets: server.saved
        ? []
        : [{ pluginName: "github", missingKeys: [{ key: "pat", label: "GitHub Classic Token" }] }],
    })
  )
  await setUpEnglish()
})
afterEach(() => void vi.unstubAllGlobals())

it("makes the editor ask again for a key removed here", async () => {
  // The editor was open before, and read the list then.
  await useWizardBootstrapStore.getState().bootstrap()
  expect(useWizardBootstrapStore.getState().missingSecrets).toEqual([])

  const root = createRoot(document.body.appendChild(document.createElement("div")))
  await act(async () => root.render(<PlatformsPanel />))
  // The dialog is drawn in a portal, outside the panel.
  const click = (text: string) =>
    act(async () => [...document.querySelectorAll("button")].find((button) => button.textContent === text)!.click())
  await click("Remove")
  await click("Remove key")

  const { missingSecrets, secretsPresence } = useWizardBootstrapStore.getState()
  expect(missingSecrets.map((missing) => missing.pluginName)).toEqual(["github"])
  expect(secretsPresence.github?.pat?.exists).toBe(false)
  await act(async () => root.unmount())
})
