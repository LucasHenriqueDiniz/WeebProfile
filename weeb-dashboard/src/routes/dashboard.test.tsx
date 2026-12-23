// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import type { Svg } from "@/lib/db/schema"
import { useSvgStore } from "@/stores/svg-store"
import DashboardPage from "./dashboard"

/** The library with the server and the session faked. */

const { list, generate } = vi.hoisted(() => ({ list: vi.fn(), generate: vi.fn() }))

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "u" }, loading: false }) }))
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  Link: ({ children }: { children: React.ReactNode }) => <a href="/">{children}</a>,
}))
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  svgApi: { list, generate },
}))
vi.mock("@/components/dashboard/DashboardLayout", () => ({
  DashboardLayout: ({ description, children }: { description?: React.ReactNode; children: React.ReactNode }) => (
    <main>
      <header>{description}</header>
      {children}
    </main>
  ),
}))

const MINUTE = 60_000
const ago = (minutes: number) => new Date(Date.now() - minutes * MINUTE).toISOString()

const card = (name: string, fields: Partial<Svg> = {}) =>
  ({
    id: name,
    name,
    size: "half",
    style: "default",
    status: "completed",
    pluginsOrder: "github",
    pluginsConfig: {},
    createdAt: "2026-11-01T12:00:00.000Z",
    updatedAt: "2026-12-10T12:00:00.000Z",
    ...fields,
  }) as unknown as Svg
const generating = (name: string, minutes: number) => card(name, { status: "generating", updatedAt: ago(minutes) })

let root: Root

const serverHas = (...svgs: Svg[]) => void list.mockImplementation(async () => ({ svgs }))
const serverIsDown = () => void list.mockRejectedValue(new Error("offline"))
const open = () => act(async () => root.render(<DashboardPage />))
const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))

const header = () => document.querySelector("header")!.textContent
const names = () => [...document.querySelectorAll("article h3")].map((title) => title.textContent)
const article = (name: string) => [...document.querySelectorAll("article")].find((a) => a.textContent?.includes(name))!
async function choose(menu: Element, pick: (item: HTMLElement) => boolean) {
  // Radix opens a menu on pointerdown, which jsdom does not have, or on Enter.
  await act(async () => void menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
  const items = [...document.querySelectorAll<HTMLElement>("[role^=menuitem]")]
  await act(async () => items.find(pick)!.click())
}

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.useFakeTimers()
  useSvgStore.setState(useSvgStore.getInitialState(), true)
  await setUpEnglish()
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ""
  list.mockReset()
  generate.mockReset()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("a generation that was cut off, in the library", () => {
  it("is failed in the counts, the filters and the order, as on its card", async () => {
    serverHas(generating("running", 5), generating("cut off", 31), ...["a", "b", "c", "d", "e"].map((n) => card(n)))
    await open()
    expect(article("cut off").textContent).toContain("Failed")
    expect(header()).toContain("1 failed")
    expect(header()).toContain("1 generating")

    await choose(document.querySelector("[aria-label='Sort by']")!, (item) => item.textContent === "Status")
    expect(names()).toEqual(["a", "b", "c", "d", "e", "cut off", "running"])

    const filter = [...document.querySelectorAll("button")].find((b) => b.textContent === "Failed1")!
    await act(async () => filter.click())
    expect(names()).toEqual(["cut off"])
  })

  it("is read again when the limit passes, once, and is failed if the server still waits", async () => {
    serverHas(generating("mine", 29))
    await open()
    expect(article("mine").textContent).toContain("Generating")
    await wait(2 * MINUTE)
    expect(article("mine").textContent).toContain("Failed")
    await wait(60 * MINUTE)
    expect(list).toHaveBeenCalledTimes(2)
  })

  it("is ready if it ended well somewhere else", async () => {
    serverHas(generating("mine", 29))
    await open()
    serverHas(card("mine"))
    await wait(2 * MINUTE)
    expect(article("mine").textContent).toContain("Ready")
    expect(header()).not.toContain("failed")
  })

  it("is not called failed on the word of a list kept from before", async () => {
    useSvgStore.setState({ svgs: [generating("mine", 60)], lastFetchTime: Date.now() - 50 * MINUTE })
    list.mockReturnValue(new Promise(() => {}))
    await open()
    expect(article("mine").textContent).toContain("Generating")
  })

  it("is asked about less and less often while the server does not answer, and right away back online", async () => {
    serverHas(generating("mine", 29))
    await open()
    serverIsDown()
    await wait(60 * MINUTE)
    expect(list.mock.calls.length).toBeGreaterThan(10)
    // Every 5 minutes from the fourth try on.
    expect(list.mock.calls.length).toBeLessThan(20)
    expect(article("mine").textContent).toContain("Generating")

    serverHas(card("mine"))
    await act(async () => void window.dispatchEvent(new Event("online")))
    expect(article("mine").textContent).toContain("Ready")
  })

  it("offers another try again after one that failed", async () => {
    const before = generating("mine", 31)
    serverHas(before)
    await open()
    serverIsDown()
    generate.mockRejectedValue(new Error("offline"))
    await choose(
      article("mine").querySelector("[aria-haspopup=menu]")!,
      (item) => item.textContent === "Force Generate"
    )
    expect(generate).toHaveBeenCalledWith("mine", true)
    expect(article("mine").textContent).toContain("Failed")
    expect(useSvgStore.getState().svgs[0]!.updatedAt).toBe(before.updatedAt)
  })
})
