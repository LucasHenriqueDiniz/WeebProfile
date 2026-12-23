// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { useSvgStore } from "@/stores/svg-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { useWizardStore } from "@/stores/wizard-store"
import EditSvgPage from "./dashboard.$id.edit"

/** The edit page around an empty editor: what it asks the server about the saved keys. */

const { session, server } = vi.hoisted(() => ({
  session: { user: () => ({ id: "u" }) },
  server: { card: {} as Record<string, unknown> },
}))

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: session.user(), loading: false }) }))
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/src/compat/next-navigation", () => ({ useParams: () => ({ id: "svg_1" }) }))
vi.mock("@/components/wizard/Wizard", () => ({ Wizard: () => null }))
vi.mock("@/components/wizard/RepositoryWizard", () => ({ RepositoryWizard: () => null }))
vi.mock("@/lib/api", () => ({
  ApiException: class extends Error {},
  svgApi: { get: async () => ({ svg: { id: "svg_1", ...server.card } }) },
  profileApi: { get: async () => ({ profile: null }) },
}))

const readList = vi.fn()
const list = async () => Response.json({ presence: { github: { pat: { exists: true } } }, missingSecrets: [] })
const down = async () => new Response(null, { status: 500 })

let root: Root

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("fetch", readList)
  readList.mockReset()
  server.card = { entityType: "repository", pluginsConfig: {} }
  useWizardBootstrapStore.getState().reset()
  await setUpEnglish()
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("the list of saved keys on the edit page", () => {
  it("is read again after a read that failed", async () => {
    const user = { id: "u" }
    session.user = () => user
    readList.mockImplementation(list)
    await act(async () => root.render(<EditSvgPage />))
    expect(readList).toHaveBeenCalledTimes(1)

    readList.mockImplementationOnce(down)
    await act(async () => useWizardBootstrapStore.getState().refreshSecretsPresence())
    expect(readList).toHaveBeenCalledTimes(3)
    expect(useWizardBootstrapStore.getState().initialized).toBe(true)
  })

  it("is not asked for over and over while the server fails", async () => {
    // As the real one: another object on every render.
    session.user = () => ({ id: "u" })
    // It stops answering at some point, for a loop to end.
    readList.mockImplementation(() => (readList.mock.calls.length > 9 ? new Promise(() => {}) : down()))
    await act(async () => root.render(<EditSvgPage />))
    expect(readList).toHaveBeenCalledTimes(1)
  })

  it("is read again by itself after the page opened to a server that failed", async () => {
    vi.useFakeTimers()
    readList.mockImplementation(down)
    await act(async () => root.render(<EditSvgPage />))
    expect(useWizardBootstrapStore.getState().initialized).toBe(false)

    readList.mockImplementation(list)
    await act(async () => void (await vi.advanceTimersByTimeAsync(5000)))
    expect(useWizardBootstrapStore.getState().initialized).toBe(true)
    const asked = readList.mock.calls.length
    await act(async () => void (await vi.advanceTimersByTimeAsync(60_000)))
    expect(readList).toHaveBeenCalledTimes(asked)
  })
})

describe("a card written through the API", () => {
  it("opens without an account's key that came in its config", async () => {
    readList.mockImplementation(list)
    server.card = {
      entityType: "profile",
      style: "default",
      size: "half",
      name: "My card",
      pluginsConfig: { github: { enabled: true, sections: ["profile"], username: "someone", pat: "a-token" } },
    }
    useSvgStore.setState({ svgCache: {} })
    await act(async () => root.render(<EditSvgPage />))

    const { github } = useWizardStore.getState().plugins
    expect(github).toMatchObject({ enabled: true, username: "someone", sections: ["profile"] })
    expect(JSON.stringify(github)).not.toContain("a-token")
  })
})
