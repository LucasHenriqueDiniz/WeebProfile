// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

vi.mock("@/i18n/use-translations", () => ({ useTranslations: () => (key: string) => key }))

let root: Root
let host: HTMLElement

beforeEach(() => {
  vi.resetModules()
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.doUnmock("./PreviewRenderer")
  vi.restoreAllMocks()
})

async function openEditor() {
  const { EditorPreview } = await import("./EditorPreview")
  await act(async () =>
    root.render(
      <>
        <button>Save</button>
        <EditorPreview plugins={{}} pluginsOrder={[]} style="default" size="half" />
      </>
    )
  )
}

it("does not keep the editor waiting for the code that draws the card", async () => {
  let arrive!: () => void
  vi.doMock("./PreviewRenderer", async () => {
    await new Promise<void>((resolve) => (arrive = resolve))
    return { PreviewRenderer: ({ size }: { size: string }) => <p>card {size}</p> }
  })
  await openEditor()
  expect(host.querySelector("button")).not.toBeNull()
  expect(host.querySelector("[role=status]")).not.toBeNull()

  await act(async () => {
    arrive()
    await vi.dynamicImportSettled()
  })
  expect(host.textContent).toContain("card half")
  expect(host.querySelector("[role=status]")).toBeNull()
})

it("keeps the editor when the code never arrives", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  vi.doMock("./PreviewRenderer", () => {
    throw new Error("Failed to fetch dynamically imported module")
  })
  await openEditor()
  await act(async () => void (await vi.dynamicImportSettled()))
  expect(host.querySelector("button")).not.toBeNull()
  expect(host.querySelector("[role=alert]")?.textContent).toContain("reload the page")
})
