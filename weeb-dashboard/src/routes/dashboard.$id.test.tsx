// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import type { Svg } from "@/lib/db/schema"
import { useSvgStore } from "@/stores/svg-store"
import SvgViewPage from "./dashboard.$id"

/** The card page with the server and the session faked. */

const { get, generate, tiles } = vi.hoisted(() => ({ get: vi.fn(), generate: vi.fn(), tiles: vi.fn() }))

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "u", user_metadata: {} }, loading: false }) }))
vi.mock("@/src/compat/next-navigation", () => ({
  useParams: () => ({ id: "svg_1" }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  svgApi: { get, generate, tiles, list: async () => ({ svgs: [] }) },
}))
vi.mock("@/components/dashboard/DashboardLayout", () => ({
  DashboardLayout: ({ description, actions, children }: Record<string, React.ReactNode>) => (
    <main>
      {description}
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

const serverHas = (svg: Svg) => void get.mockImplementation(async () => ({ svg }))
const serverIsDown = () => void get.mockRejectedValue(new Error("offline"))

/** Opens the page of a card the server has, with one kept from a read `minutesAgo`. */
async function open(svg: Svg, cached: Svg = svg, minutesAgo = 0) {
  serverHas(svg)
  await openKept(cached, minutesAgo)
}
async function openKept(cached: Svg, minutesAgo: number) {
  useSvgStore.setState({ svgCache: { svg_1: { svg: cached, timestamp: Date.now() - minutesAgo * 60_000 } } })
  await act(async () => root.render(<SvgViewPage />))
}

const regenerate = () => page.querySelector<HTMLButtonElement>('button[aria-label="Regenerate"]')!

beforeAll(setUpEnglish)
beforeEach(() => {
  tiles.mockResolvedValue({ tiles: [], narrow: false })
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  page = document.body.appendChild(document.createElement("div"))
  root = createRoot(page)
})
afterEach(async () => {
  await act(async () => root.unmount())
  page.remove()
  get.mockReset()
  generate.mockReset()
  tiles.mockReset()
})

/** The snippets on the page, as text. */
const snippets = () => [...page.querySelectorAll("pre, code")].map((element) => element.textContent ?? "")

describe("what a README gets", () => {
  const PHONE_LINE = "On a phone, the README shows the narrow version."
  const address = (path: string) => `${window.location.origin}/svg/${path}`

  it("is the card alone without a phone version", async () => {
    await open(card({}))
    expect(snippets()).toContain(
      `<p align="center"><img align="top" alt="My card" src="${address("svg_1.svg")}" /></p>`
    )
    expect(page.textContent).not.toContain(PHONE_LINE)
  })

  it("is a <picture> with a line about it when the card has one", async () => {
    tiles.mockResolvedValue({ tiles: [], narrow: true })
    await open(card({}))
    expect(snippets()).toContain(
      `<p align="center"><picture><source media="(max-width: 1011px)" srcset="${address("svg_1-narrow.svg")}" />` +
        `<img align="top" alt="My card" src="${address("svg_1.svg")}" /></picture></p>`
    )
    expect(page.textContent).toContain(PHONE_LINE)
  })

  it("is copied only once it is known whether the card has one", async () => {
    let answer!: (stored: { tiles: []; narrow: boolean }) => void
    tiles.mockReturnValue(new Promise((done) => (answer = done)))
    const copy = () => [...page.querySelectorAll("button")].find((each) => each.textContent === "Copy the code")!
    await open(card({}))
    expect(copy().disabled).toBe(true)
    await act(async () => answer({ tiles: [], narrow: true }))
    expect(copy().disabled).toBe(false)
    expect(snippets().join()).toContain("svg_1-narrow.svg")
  })

  it("gives no links to copy until it is known which image the last update gave each", async () => {
    const site = (name: string) => ({ href: `https://${name}.example/`, title: name, layout: "drawing" })
    const websites = { pluginsOrder: "websites" }
    const copy = () => [...page.querySelectorAll("button")].find((each) => each.textContent === "Copy")!
    tiles.mockResolvedValue({ tiles: [site("a"), site("b")], narrow: false })
    await open(card(websites))
    expect(copy().disabled).toBe(false)

    let updated!: (result: object) => void
    generate.mockReturnValue(new Promise((done) => (updated = done)))
    await act(async () => regenerate().click())
    // The images change before the page is told
    expect(copy().disabled).toBe(true)

    let answer!: (stored: object) => void
    tiles.mockReturnValue(new Promise((done) => (answer = done)))
    await act(async () =>
      updated({ success: true, svg: card({ ...websites, lastGeneratedAt: "2026-12-22T12:00:00.000Z" }) })
    )
    expect(copy().disabled).toBe(true)
    await act(async () => answer({ tiles: [site("b"), site("a")], narrow: false }))
    expect(copy().disabled).toBe(false)
    expect(snippets().join()).toMatch(/b\.example.*0\.svg.*a\.example.*1\.svg/)
  })

  it("has a snippet of one link per drawing, apart from the sites in a grid", async () => {
    tiles.mockResolvedValue({
      tiles: [
        { href: "https://a.example/", title: "A", layout: "drawing", variants: ["narrow"] },
        { href: "https://b.example/", title: "B", layout: "grid" },
        { href: "https://c.example/", title: "C", layout: "drawing" },
      ],
      narrow: false,
    })
    await open(card({ pluginsOrder: "websites" }))

    expect(snippets()).toContain(
      '<p align="center">' +
        `<a href="https://a.example/"><picture><source media="(max-width: 1011px)" srcset="${address("svg_1/0-narrow.svg")}" />` +
        `<img align="top" alt="A" src="${address("svg_1/0.svg")}" /></picture></a> ` +
        `<a href="https://c.example/"><img align="top" alt="C" src="${address("svg_1/2.svg")}" /></a>` +
        "</p>"
    )
    expect(snippets()).toContain(
      `<p align="center"><a href="https://b.example/"><img align="top" width="33%" alt="B" src="${address("svg_1/1.svg")}" /></a></p>`
    )
    expect(page.textContent).toContain("One link per drawing")
  })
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

  it("is ready again when the request did not get to the server", async () => {
    generate.mockRejectedValue(new Error("offline"))
    await open(card({}))
    serverIsDown()
    await act(async () => regenerate().click())
    expect(regenerate().disabled).toBe(false)
    expect(page.textContent).toContain("Ready")
    expect(useSvgStore.getState().svgCache.svg_1?.svg).toEqual(card({}))
  })
})

describe("a card left generating", () => {
  const MINUTE = 60_000
  const generating = (minutes: number, fields: Partial<Svg> = {}) =>
    card({ status: "generating", updatedAt: new Date(Date.now() - minutes * MINUTE).toISOString(), ...fields })
  const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))

  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it("counts as failed after 30 minutes: another try is offered and the server left alone", async () => {
    await open(generating(31, { lastError: "An error of the generation before" }))
    expect(regenerate().disabled).toBe(false)
    expect(page.querySelector("[role=status]")?.textContent).toContain("This card has not updated since")
    expect(page.textContent).toContain("Failed")
    expect(page.textContent).not.toContain("An error of the generation before")
    await wait(MINUTE)
    expect(get).toHaveBeenCalledTimes(1)
  })

  it("is waited for until then, and turns by itself on a page left open", async () => {
    await open(generating(29))
    expect(regenerate().disabled).toBe(true)
    expect(page.querySelector("[role=status]")).toBeNull()
    await wait(30_000)
    expect(get).toHaveBeenCalledTimes(11)

    await wait(MINUTE)
    expect(regenerate().disabled).toBe(false)
    expect(page.querySelector("[role=status]")).not.toBeNull()
    const asked = get.mock.calls.length
    await wait(10 * MINUTE)
    expect(get).toHaveBeenCalledTimes(asked)
  })

  it("is not called failed before the server says how it ended", async () => {
    // Read 2 minutes ago, when it could still end well, and it did.
    let answer = (_: { svg: Svg }) => {}
    get.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    await openKept(generating(31), 2)
    expect(page.textContent).toContain("Generating")
    expect(page.querySelector("[role=status]")).toBeNull()

    await act(async () => answer({ svg: card({}) }))
    expect(page.textContent).toContain("Ready")
  })

  it("is asked about again, less and less often, while the server does not answer", async () => {
    await open(generating(29))
    serverIsDown()
    await wait(2 * MINUTE)
    expect(page.textContent).toContain("Generating")
    const asked = get.mock.calls.length
    await wait(10 * MINUTE)
    expect(get.mock.calls.length - asked).toBeGreaterThan(0)
    expect(get.mock.calls.length - asked).toBeLessThan(5)

    serverHas(card({}))
    await wait(20 * MINUTE)
    expect(page.textContent).toContain("Ready")
  })

  it("is asked about right away once back online", async () => {
    await open(generating(29))
    serverIsDown()
    await wait(12 * MINUTE)
    const asked = get.mock.calls.length

    serverHas(card({}))
    await act(async () => void window.dispatchEvent(new Event("online")))
    expect(get).toHaveBeenCalledTimes(asked + 1)
    expect(page.textContent).toContain("Ready")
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
