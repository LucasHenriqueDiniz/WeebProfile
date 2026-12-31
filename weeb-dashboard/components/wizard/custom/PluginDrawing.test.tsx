// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { useWizardStore } from "@/stores/wizard-store"
import type { PluginWorkspace } from "../usePluginWorkspace"
import { PluginDrawing } from "./PluginDrawing"

let root: Root
let page: HTMLElement
const OWN = '<svg viewBox="0 0 415 100"><text>Mine</text></svg>'

const workspace = (card: string) =>
  ({
    card,
    missingConfigs: [],
    plugins: {
      github: { sections: ["custom"], sectionConfigs: { custom: { custom_design: "own", custom_svg: OWN } } },
    },
    setSectionConfig: () => {},
    goToField: () => {},
  }) as unknown as PluginWorkspace

beforeAll(setUpEnglish)
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  Element.prototype.scrollIntoView = () => {}
  page = document.createElement("div")
  document.body.replaceChildren(page)
  root = createRoot(page)
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const field = () => page.querySelector<HTMLTextAreaElement>('textarea[aria-label="Code of the drawing"]')!
const show = async (card: string) => {
  await act(async () => root.render(<PluginDrawing workspace={workspace(card)} plugin="github" />))
  const code = [...page.querySelectorAll("button")].find((each) => each.textContent?.trim() === "See the code")!
  await act(async () => code.click())
}
const leave = async () => {
  await act(async () => root.unmount())
  root = createRoot(page)
}

describe("the drawing of a plugin", () => {
  it("keeps code with a mistake for its own card only", async () => {
    await show("first")
    vi.useFakeTimers()
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(field(), "<svg>")
      field().dispatchEvent(new Event("input", { bubbles: true }))
    })
    await act(async () => void vi.advanceTimersByTime(300))
    vi.useRealTimers()
    await leave()
    await show("second")
    expect(field().value).toBe(OWN)
    await leave()
    await show("first")
    expect(field().value).toBe("<svg>")
  })

  it("offers a phone version only to a card that gets one", async () => {
    const drawings = { github: { enabled: true, sections: ["custom"] } }
    const wide = { size: "full", style: "default", customCss: "", animations: false, plugins: drawings }
    const offered = async (state: object) => {
      useWizardStore.setState(state as never)
      await show("wide")
      const found = [...page.querySelectorAll("button")].some((each) => each.textContent?.trim() === "Phone version")
      await leave()
      return found
    }
    const before = useWizardStore.getState()
    try {
      expect(await offered(wide)).toBe(true)
      for (const other of [
        { size: "half" },
        { style: "terminal" },
        { customCss: "rect{}" },
        { animations: true },
        { plugins: { ...drawings, steam: { enabled: true, sections: ["statistics"] } } },
      ]) {
        expect(await offered({ ...wide, ...other })).toBe(false)
      }
    } finally {
      useWizardStore.setState(before)
    }
  })
})
