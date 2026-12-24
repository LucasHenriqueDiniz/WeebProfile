// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vitest"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import NewRepositorySvgPage from "./dashboard.new.repository"

const { opened } = vi.hoisted(() => ({ opened: [] as unknown[] }))
vi.mock("@/components/wizard/RepositoryWizard", () => ({
  RepositoryWizard: () => {
    opened.push(useRepositoryWizardStore.getState().sectionConfigs)
    return null
  },
}))
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "u" }, loading: false }) }))
vi.mock("@/hooks/useWizardBootstrap", () => ({ useWizardBootstrap: () => undefined }))
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

// The options are read once, when the editor opens: with the card edited before still in the
// store, a new card came up with that card's texts, and saved them.
it("opens the editor with nothing of the card edited before", async () => {
  useRepositoryWizardStore.getState().setSectionConfig("banner", { banner_title: "Another card" })
  const root = createRoot(document.createElement("div"))
  await act(async () => root.render(<NewRepositorySvgPage />))
  expect(opened.length).toBeGreaterThan(0)
  expect(JSON.stringify(opened)).not.toContain("Another card")
  await act(async () => root.unmount())
})
