// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import type { Svg } from "@/lib/db/schema"
import SvgViewPage from "./dashboard.$id"

/** The card page with the server, the session and the store faked. */

const { store, getSvg, generate } = vi.hoisted(() => {
  /** What the server has, and what the store kept from before. */
  const store = { svg: null as unknown, cached: null as unknown }
  return { store, getSvg: vi.fn(async () => store.svg), generate: vi.fn() }
})

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "u", user_metadata: {} }, loading: false }) }))
vi.mock("@/src/compat/next-navigation", () => ({
  useParams: () => ({ id: "svg_1" }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock("@/stores/svg-store", () => ({
  useSvgStore: () => ({
    getSvg,
    getSvgSync: () => store.cached,
    updateSvg: vi.fn(),
    svgs: [],
    fetchSvgs: vi.fn(),
  }),
}))
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  svgApi: { generate },
}))
vi.mock("@/components/dashboard/DashboardLayout", () => ({
  DashboardLayout: ({ actions, children }: { actions?: React.ReactNode; children: React.ReactNode }) => (
    <main>
      {actions}
      {children}
    </main>
  ),
}))
vi.mock("@/components/dashboard/ProfileReadmePanel", () => ({ ProfileReadmePanel: () => null }))

const REVOKED =
  "GitHub rejected the token (401 Bad credentials): it is invalid, expired or revoked. " +
  "Create a new classic token and save it in the GitHub plugin, in the editor of a profile card."

const card = (fields: Partial<Svg>) =>
  ({
    id: "svg_1",
    name: "My card",
    size: "half",
    style: "default",
    status: "completed",
    pluginsOrder: "github",
    pluginsConfig: {},
    storageUrl: "https://r2.example/svg_1.svg",
    lastError: null,
    lastGeneratedAt: "2026-12-10T12:00:00.000Z",
    createdAt: "2026-11-01T12:00:00.000Z",
    updatedAt: "2026-12-10T12:00:00.000Z",
    ...fields,
  }) as unknown as Svg

let root: Root
let page: HTMLElement

async function open(svg: Svg, cached: Svg | null = svg) {
  store.svg = svg
  store.cached = cached
  await act(async () => root.render(<SvgViewPage />))
}

const regenerate = () => page.querySelector<HTMLButtonElement>('button[aria-label="Regenerate"]')!

beforeAll(setUpEnglish)
beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  page = document.body.appendChild(document.createElement("div"))
  root = createRoot(page)
})
afterEach(async () => {
  await act(async () => root.unmount())
  page.remove()
  generate.mockReset()
})

describe("a card that stopped updating", () => {
  const failed = {
    status: "failed",
    lastError: `[PARTIAL_PLUGIN_FAILURE] Plugin error(s): ${JSON.stringify({ github: REVOKED })}`,
  }

  it("says why and since when, over the last good image", async () => {
    await open(card(failed))
    expect(page.querySelector("img[alt='My card']")).not.toBeNull()
    expect(page.textContent).toContain("This card has not updated since December 10, 2026")
    expect(page.textContent).toContain("GitHub: GitHub rejected the token: it is invalid, expired or revoked.")
    expect(page.textContent).not.toContain("PARTIAL_PLUGIN_FAILURE")
  })

  it("says why when it never had an image, once", async () => {
    await open(card({ ...failed, storageUrl: null, lastGeneratedAt: null }))
    expect(page.querySelector("img[alt='My card']")).toBeNull()
    expect(page.textContent?.split("GitHub rejected the token")).toHaveLength(2)
  })

  it("drops the notice of a card that was edited and generated again", async () => {
    await open(card({}), card(failed))
    expect(page.querySelector("[role=status]")).toBeNull()
    expect(page.textContent).toContain("Ready")
  })

  it("shows no notice on a card that works", async () => {
    await open(card({}))
    expect(page.querySelector("[role=status]")).toBeNull()
  })
})

describe("a new card that never got an image", () => {
  const button = (text: string) => [...page.querySelectorAll("button")].find((b) => b.textContent === text)
  const failed = (myanimelist: string) =>
    card({
      status: "failed",
      storageUrl: null,
      storagePath: null,
      lastGeneratedAt: null,
      lastError: `Plugin error(s): ${JSON.stringify({ myanimelist })}`,
    })

  it("offers the editor, not another try, when its favorites are blocked", async () => {
    await open(failed("GET https://jikan-edge.example/v1/users/x/favorites HTTP 502 UPSTREAM_SUSPICIOUS: no copy"))
    expect(page.textContent).toContain("turn its favorites sections off")
    expect(page.textContent).not.toContain("UPSTREAM_SUSPICIOUS")
    expect(button("Edit")).toBeDefined()
    expect(button("Try Again")).toBeUndefined()
  })

  it("offers another try for a failure that can pass", async () => {
    await open(failed("Jikan Edge request timed out"))
    expect(button("Try Again")).toBeDefined()
  })
})

describe("the regenerate button", () => {
  it("is ready again after a generation that worked", async () => {
    generate.mockResolvedValue({ success: true, svg: card({ lastGeneratedAt: "2026-12-22T12:00:00.000Z" }) })
    await open(card({}))
    await act(async () => regenerate().click())
    expect(generate).toHaveBeenCalledWith("svg_1", true)
    expect(regenerate().disabled).toBe(false)
    expect(regenerate().querySelector(".animate-spin")).toBeNull()
  })

  it("stops spinning after one that failed", async () => {
    generate.mockRejectedValue(new Error("boom"))
    await open(card({}))
    await act(async () => regenerate().click())
    expect(regenerate().querySelector(".animate-spin")).toBeNull()
  })
})

describe("a card left generating", () => {
  const MINUTE = 60_000
  const generating = (minutes: number, fields: Partial<Svg> = {}) =>
    card({ status: "generating", updatedAt: new Date(Date.now() - minutes * MINUTE).toISOString(), ...fields })
  const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))

  beforeEach(() => {
    vi.useFakeTimers()
    getSvg.mockClear()
  })
  afterEach(() => void vi.useRealTimers())

  it("counts as failed after 30 minutes: another try is offered and the server left alone", async () => {
    await open(generating(31, { lastError: "An error of the generation before" }))
    expect(regenerate().disabled).toBe(false)
    expect(page.querySelector("[role=status]")?.textContent).toContain("This card has not updated since")
    expect(page.textContent).toContain("Failed")
    expect(page.textContent).not.toContain("An error of the generation before")
    await wait(MINUTE)
    expect(getSvg).toHaveBeenCalledTimes(1)
  })

  it("is waited for until then, and turns by itself on a page left open", async () => {
    await open(generating(29))
    expect(regenerate().disabled).toBe(true)
    expect(page.querySelector("[role=status]")).toBeNull()
    await wait(30_000)
    expect(getSvg).toHaveBeenCalledTimes(11)

    // The server stops answering: only the page's own clock is left to tell.
    getSvg.mockRejectedValueOnce(new Error("offline"))
    await wait(MINUTE)
    expect(regenerate().disabled).toBe(false)
    expect(page.querySelector("[role=status]")).not.toBeNull()
    expect(getSvg).toHaveBeenCalledTimes(12)
  })

  it("is not one that was just asked for, on a card from days ago", async () => {
    generate.mockReturnValue(new Promise(() => {}))
    await open(card({}))
    await act(async () => regenerate().click())
    expect(regenerate().disabled).toBe(true)
    expect(page.textContent).toContain("Generating")
    expect(page.querySelector("[role=status]")).toBeNull()
  })
})
