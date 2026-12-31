// @vitest-environment jsdom
import { act, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { apiPost } from "@/lib/api/client"
import { setUpEnglish } from "@/lib/test-i18n"
import { loadSitePages, resetSitePages } from "@/stores/site-pages-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { SectionOptionsForm } from "../SectionOptionsForm"

vi.mock("@/lib/api/client", async (actual) => ({
  ...(await actual<typeof import("@/lib/api/client")>()),
  apiPost: vi.fn(),
}))

type Config = Record<string, unknown>
type Site = Record<string, unknown>

const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
// jsdom has no canvas to make a picture smaller
vi.mock("@/lib/utils/prepare-picture", () => ({ prepareImage: async () => PIXEL }))

const ALPHA = { url: "https://alpha.dev", title: "Alpha" }
const BETA = { url: "https://beta.dev", title: "Beta" }

let root: Root
let page: HTMLElement
/** The section's options as the card has them now. */
let card: Config
const sites = () => card.websites_items as Site[]

beforeAll(async () => {
  await setUpEnglish()
  // What the form asks for beside itself
  await Promise.all([import("../ObjectArrayInput"), import("./SiteDrawing")])
})
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  Element.prototype.scrollIntoView = () => {}
  Element.prototype.hasPointerCapture = () => false
  resetSitePages()
  vi.mocked(apiPost).mockReset()
  vi.mocked(apiPost).mockResolvedValue({
    values: { "https://alpha.dev/": { title: "From the page" }, "https://beta.dev/": {} },
  })
  page = document.createElement("div")
  document.body.replaceChildren(page)
  root = createRoot(page)
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function Form({ initial, id }: { initial: Config; id?: string }) {
  const [config, setConfig] = useState(initial)
  card = config
  return (
    <SectionOptionsForm
      plugin="websites"
      section="websites"
      card={id}
      sectionConfig={config}
      onConfigChange={setConfig}
    />
  )
}

const open = async (items: Site[], config: Config = {}, id?: string) => {
  await act(async () => {
    root.render(<Form id={id} initial={{ websites_variant: "banner", websites_items: items, ...config }} />)
  })
  await act(async () => loadSitePages(items as never))
  await act(() => vi.waitFor(() => expect(page.querySelector('input[type="text"]')).toBeTruthy()))
}

const all = <E extends Element = HTMLElement>(selector: string) => [...page.querySelectorAll<E>(selector)]
const button = (text: string) => all("button").find((each) => each.textContent?.trim() === text)!
const press = (element: Element) => act(async () => (element as HTMLElement).click())
const type = (field: Element, value: string) =>
  act(async () => {
    const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
    Object.getOwnPropertyDescriptor(prototype.prototype, "value")!.set!.call(field, value)
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
/** The buttons that open the panels, one per site with an address. */
const panels = () => all("button[aria-label*=': ']")
const panel = (site: string) => panels().find((each) => each.getAttribute("aria-label")!.endsWith(`: ${site}`))!
const tile = (name: string) => all("li > button[aria-pressed]").find((each) => each.textContent === name)!
const pictures = () => all<HTMLImageElement>('img[src^="data:image/svg+xml"].max-w-full')
const drawing = (image: HTMLImageElement) => decodeURIComponent(image.src)
const moveDown = () => press(all("button[aria-label='Move down']")[0]!)

describe("the drawing of a site", () => {
  it("is not there for half an address, and is for a whole one", async () => {
    await open([{ url: "https://" }])
    expect(pictures()).toHaveLength(0)
    expect(panels()).toHaveLength(0)

    await type(all<HTMLInputElement>('input[type="text"]')[0]!, "alpha.dev")
    expect(pictures()).toHaveLength(1)
    expect(panel("alpha.dev")).toBeTruthy()
  })

  it("gives no request for an AI before the page is asked for and read", async () => {
    const items = [{ url: "https://alpha.dev" }]
    let answer!: (pages: object) => void
    vi.mocked(apiPost).mockReturnValue(new Promise((give) => (answer = give)))
    await act(async () => root.render(<Form initial={{ websites_variant: "banner", websites_items: items }} />))
    await act(() => vi.waitFor(() => expect(panels()).toHaveLength(1)))
    await press(panel("alpha.dev"))
    await press(all("button[aria-controls]").find((each) => each.textContent?.includes("Ask an AI"))!)
    const copy = () => button("Copy the request") as HTMLButtonElement
    expect(copy().disabled).toBe(true)
    await act(async () => loadSitePages(items as never))
    expect(copy().disabled).toBe(true)
    await act(async () => answer({ values: { "https://alpha.dev/": { title: "From the page" } } }))
    expect(copy().disabled).toBe(false)
  })

  it("does not wait for a page nobody asks for, as with the section out of the card", async () => {
    useWizardBootstrapStore.setState({ initialized: true })
    try {
      const items = [{ url: "https://alpha.dev" }]
      await act(async () => root.render(<Form initial={{ websites_variant: "banner", websites_items: items }} />))
      await act(() => vi.waitFor(() => expect(panels()).toHaveLength(1)))
      await press(panel("alpha.dev"))
      await press(all("button[aria-controls]").find((each) => each.textContent?.includes("Ask an AI"))!)
      expect((button("Copy the request") as HTMLButtonElement).disabled).toBe(false)
    } finally {
      useWizardBootstrapStore.setState({ initialized: false })
    }
  })

  it("has what was typed over what the page says", async () => {
    await open([{ url: "https://alpha.dev" }, BETA])
    expect(drawing(pictures()[0]!)).toContain("From the page")
    expect(drawing(pictures()[1]!)).toContain("Beta")
  })

  it("is not shown by the other styles", async () => {
    await open([ALPHA], { websites_variant: "grid" })
    expect(panels()).toHaveLength(0)
    expect(pictures()).toHaveLength(0)
  })

  it("stores a chosen design in that site only", async () => {
    await open([ALPHA, BETA])
    await press(panel("Beta"))
    await press(tile("Balloon"))
    expect(sites()[1]).toEqual({ ...BETA, custom_design: "balloon" })
    expect(sites()[0]).toEqual(ALPHA)
  })

  it.each([
    ["banner", "Window", "one animated banner"],
    ["pill", "Button", "one small animated button (a pill)"],
  ])("asks an AI for a %s with the site's title", async (variant, first, asked) => {
    const copied = vi.fn(async (_text: string) => {})
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: copied } })
    await open([ALPHA], { websites_variant: variant })
    await press(panel("Alpha"))
    expect(tile(first).getAttribute("aria-pressed")).toBe("true")
    await press(all("button[aria-controls]").find((each) => each.textContent?.startsWith("Ask an AI"))!)
    await press(button("Copy the request"))
    expect(copied.mock.calls[0]![0]).toContain(asked)
    expect(copied.mock.calls[0]![0]).toContain('title = "Alpha"')
  })

  it("closes its panel when the site moves, and keeps what was chosen", async () => {
    await open([ALPHA, BETA])
    await press(panel("Alpha"))
    await press(tile("Shop"))
    await moveDown()
    expect(sites()).toEqual([BETA, { ...ALPHA, custom_design: "shop" }])
    expect(panels().map((each) => each.getAttribute("aria-expanded"))).toEqual(["false", "false"])
  })

  it("still knows what was set in each design after its panel closes", async () => {
    await open([ALPHA])
    await press(panel("Alpha"))
    await press(tile("Balloon"))
    const file = all("button")
      .find((each) => each.textContent === "Icon")!
      .parentElement!.querySelector("input")!
    Object.defineProperty(file, "files", { value: [new File(["x"], "me", { type: "image/png" })] })
    await act(async () => void file.dispatchEvent(new Event("change", { bubbles: true })))
    expect(sites()[0]!.custom_fields).toEqual({ icon: PIXEL })

    // This one has no icon
    await press(tile("Window"))
    expect(sites()[0]).not.toHaveProperty("custom_fields")
    await press(panel("Alpha"))
    await press(panel("Alpha"))
    await press(tile("Balloon"))
    expect(sites()[0]!.custom_fields).toEqual({ icon: PIXEL })
  })

  it("says that the screenshot comes with the card, where the drawing has a picture", async () => {
    const says = "The screenshot of the page comes in when the card is generated."
    await open([{ ...ALPHA, image_source: "screenshot" }])
    expect(page.textContent).toContain(says)
    await press(panel("Alpha"))
    await press(tile("Balloon"))
    expect(page.textContent).not.toContain(says)
  })

  const typeCode = async () => {
    const own = '<svg viewBox="0 0 415 100"><text>Mine</text></svg>'
    await press(panel("Alpha"))
    await press(button("See the code"))
    await type(page.querySelector('textarea[aria-label="Code of the drawing"]')!, own.replace("Mine", "Typed"))
    return own
  }

  it("writes code still waiting into its own site after it moved", async () => {
    const own = '<svg viewBox="0 0 415 100"><text>Mine</text></svg>'
    await open([{ ...ALPHA, custom_design: "own", custom_svg: own }, BETA])
    vi.useFakeTimers()
    await typeCode()
    await moveDown()
    expect(sites()[0]).toEqual(BETA)
    expect(sites()[1]!.custom_svg).toContain("Typed")
  })

  it("does not bring the old style back when it goes away with code still waiting", async () => {
    const own = '<svg viewBox="0 0 415 100"><text>Mine</text></svg>'
    await open([{ ...ALPHA, custom_design: "own", custom_svg: own }])
    vi.useFakeTimers()
    await typeCode()
    Element.prototype.releasePointerCapture = () => {}
    const style = page.querySelector<HTMLElement>('[role="combobox"]')!
    await act(async () => void style.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    const grid = [...document.querySelectorAll('[role="option"]')].find((each) => each.textContent?.startsWith("Grid"))!
    await act(async () => void grid.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    expect(card.websites_variant).toBe("grid")
    expect(sites()[0]!.custom_svg).toContain("Typed")
  })

  it.each(["banner", "pill"])("says nothing of the letter an icon stands in for, in a %s", async (variant) => {
    vi.mocked(apiPost).mockResolvedValue({
      values: { "https://alpha.dev/": { description: "A site", icon: PIXEL, image: PIXEL } },
    })
    await open([ALPHA], { websites_variant: variant })
    await press(panel("Alpha"))
    for (const name of variant === "banner" ? ["Window", "Shop", "Balloon"] : ["Button", "Arrow"]) {
      await press(tile(name))
      expect(page.textContent).not.toContain("is empty today")
    }
  })

  it("offers to try the page again when it could not be read", async () => {
    vi.mocked(apiPost).mockRejectedValueOnce(new Error("no"))
    vi.spyOn(console, "error").mockImplementation(() => {})
    await open([ALPHA])
    expect(page.textContent).toContain("The page could not be read right now.")
    await press(button("Try again"))
    expect(apiPost).toHaveBeenCalledTimes(2)
    expect(page.textContent).not.toContain("could not be read")
  })
})

describe("the sites a card leaves out", () => {
  const REPEATED = "This address is already on the list. The card shows each site once."
  const BEYOND = "The card shows only the first 1 sites."

  it("says an address is repeated, and draws it once", async () => {
    await open([ALPHA, { url: "alpha.dev/", title: "Different" }, BETA])
    expect(page.textContent).toContain(REPEATED)
    expect(pictures()).toHaveLength(2)
    expect(panels()).toHaveLength(2)
  })

  it("says a site is past the maximum, counted as the card counts, and still draws it", async () => {
    await open([{ url: "https://" }, ALPHA, { ...ALPHA }, BETA], { websites_max: 1 })
    expect(page.textContent!.split(BEYOND)).toHaveLength(2)
    expect(pictures()).toHaveLength(2)
    expect(panel("Beta")).toBeTruthy()
  })

  it("says neither in the other styles", async () => {
    await open([ALPHA, ALPHA, BETA], { websites_variant: "grid", websites_max: 1 })
    expect(page.textContent).not.toContain(REPEATED)
    expect(page.textContent).not.toContain(BEYOND)
  })
})

describe("an old list with an item that is not one", () => {
  it("leaves it out and edits the others", async () => {
    await open([null as never, ALPHA], { websites_variant: "grid" })
    expect(all<HTMLInputElement>('input[type="text"]')[1]!.value).toBe("Alpha")
    await type(all<HTMLInputElement>('input[type="text"]')[1]!, "First")
    expect(sites()).toEqual([{ ...ALPHA, title: "First" }])
  })
})

describe("what is kept of a site's panel", () => {
  it("is of one card only", async () => {
    const own = '<svg viewBox="0 0 415 100"><text>Mine</text></svg>'
    const items = [{ ...ALPHA, custom_design: "own", custom_svg: own }]
    const field = () => page.querySelector<HTMLTextAreaElement>('textarea[aria-label="Code of the drawing"]')!
    const show = async (id: string) => {
      await open(items, {}, id)
      await press(panel("Alpha"))
      await press(button("See the code"))
    }
    const leave = async () => {
      await act(async () => root.unmount())
      root = createRoot(page)
    }
    await show("first")
    vi.useFakeTimers()
    await type(field(), "<svg>")
    await act(async () => void vi.advanceTimersByTime(300))
    vi.useRealTimers()
    await leave()
    await show("second")
    expect(field().value).toBe(own)
    await leave()
    await show("first")
    expect(field().value).toBe("<svg>")
  })

  it("has the settings of the person's drawing apart in its item while a design is shown", async () => {
    const own = '<svg viewBox="0 0 415 100"><rect fill="{{$tint "Tint" = #abc}}"/></svg>'
    await open([{ ...ALPHA, custom_design: "own", custom_svg: own, custom_fields: { tint: "#123456" } }, BETA])
    await press(panel("Alpha"))
    await press(tile("Balloon"))
    expect(sites()[0]).toEqual({
      ...ALPHA,
      custom_design: "balloon",
      custom_svg: own,
      custom_own_fields: { tint: "#123456" },
    })
    await press(tile("Your drawing"))
    expect(sites()[0]).toEqual({ ...ALPHA, custom_design: "own", custom_svg: own, custom_fields: { tint: "#123456" } })
    expect(sites()[1]).toEqual(BETA)
  })
})

describe("a list without anything above its items", () => {
  it("edits, moves and removes as it did", async () => {
    await open([ALPHA, BETA], { websites_variant: "grid" })
    await type(all<HTMLInputElement>('input[type="text"]')[1]!, "First")
    await type(all<HTMLInputElement>('input[type="text"]')[1]!, "")
    // A field left empty stays in its item
    expect(sites()[0]).toEqual({ ...ALPHA, title: "" })
    await moveDown()
    expect(sites().map((site) => site.url)).toEqual([BETA.url, ALPHA.url])
    await press(all("button[aria-label='Remove item']")[0]!)
    expect(sites()).toEqual([{ ...ALPHA, title: "" }])
  })
})
