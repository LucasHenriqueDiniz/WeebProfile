// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { SectionOptionsForm } from "./SectionOptionsForm"

/** The form of the Custom section: the person's drawing is typed only when it is the one chosen. */

let root: Root
let onConfigChange: ReturnType<typeof vi.fn>

beforeEach(async () => {
  await setUpEnglish()
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  document.body.innerHTML = "<div id=root></div>"
  root = createRoot(document.getElementById("root")!)
  onConfigChange = vi.fn()
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
})

const open = (sectionConfig: Record<string, unknown>) =>
  act(async () =>
    root.render(
      <SectionOptionsForm
        plugin="github"
        section="custom"
        sectionConfig={sectionConfig}
        onConfigChange={onConfigChange}
      />
    )
  )

const field = () => document.querySelector("textarea")

describe("the Custom section's form", () => {
  it("has no field for the drawing while a design of the gallery is chosen", async () => {
    await open({})
    expect(document.body.textContent).toContain("Drawing")
    expect(field()).toBeNull()
    expect(document.body.textContent).not.toContain("Settings of the drawing")
  })

  it("types the person's own drawing in a plain field, spell check off", async () => {
    await open({ custom_design: "own", custom_svg: "<svg/>", custom_fields: { sky: "#fff" } })
    expect(field()!.id).toBe("github-custom-custom_svg")
    expect(field()!.value).toBe("<svg/>")
    expect(field()!.getAttribute("spellcheck")).toBe("false")
    expect(document.body.textContent).not.toContain("Settings of the drawing")

    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(field(), "<svg></svg>")
      field()!.dispatchEvent(new Event("input", { bubbles: true }))
    })
    expect(onConfigChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ custom_svg: "<svg></svg>", custom_fields: { sky: "#fff" } })
    )
  })
})
