// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useThemeStore } from "@/stores/theme-store"
import { PreviewSvgContainer } from "./PreviewSvgContainer"

// The theme store asks for the system's theme as it loads, and jsdom has no matchMedia.
vi.hoisted(() => {
  window.matchMedia = ((media: string) => ({
    media,
    matches: false,
    addEventListener: () => {},
  })) as unknown as typeof window.matchMedia
})

let root: Root
let page: HTMLElement

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  page = document.body.appendChild(document.createElement("div"))
  root = createRoot(page)
})
afterEach(async () => {
  await act(async () => root.unmount())
  page.remove()
  vi.unstubAllGlobals()
})

/** The main text's color of a fixed card, as the preview draws it. */
async function textOn(siteTheme: "light" | "dark", colorVariant?: "light" | "dark") {
  useThemeStore.setState({ resolvedTheme: siteTheme })
  await act(async () =>
    root.render(
      <PreviewSvgContainer width={415} height={100} size="half" style="default" colorVariant={colorVariant}>
        text
      </PreviewSvgContainer>
    )
  )
  const card = page.querySelector("iframe")!.contentDocument!.querySelector<HTMLElement>(".default-container")!
  return card.style.getPropertyValue("--default-color-default")
}

describe("the editor's preview of a card with no background", () => {
  it("is drawn for the site's theme, which is what is under it", async () => {
    const light = await textOn("light")
    const dark = await textOn("dark")

    expect(light).toBe("#717e8a")
    expect(dark).toBe("#9fa9b5")
  })

  it("is drawn for the page it is told to show", async () => {
    expect(await textOn("dark", "light")).toBe("#717e8a")
  })
})
