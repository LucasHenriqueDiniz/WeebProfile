// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { Stage } from "./Stage"

let root: Root

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    }
  )
  await setUpEnglish()
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
})

it.each([
  ["the person's, when all of it is", [{ plugin: "github", section: "custom" }], true, "your data"],
  ["the sample's", [{ plugin: "github", section: "profile" }], false, "sample data"],
  ["the sample's, while nothing is on it", [], true, "sample data"],
])("says that the data of the card is %s", async (_, sections, yours, says) => {
  await act(async () =>
    root.render(
      <Stage size="half" sections={sections} yours={yours}>
        {() => null}
      </Stage>
    )
  )
  expect(document.querySelector("header p")!.textContent).toBe(`README.md · ${says}`)
})
