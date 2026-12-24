// @vitest-environment jsdom
import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { PreviewRenderer } from "./PreviewRenderer"

let answer: () => void
const plugin = {
  fetchData: vi.fn(() => new Promise((resolve) => (answer = () => resolve({ ok: true })))),
  render: ({ title }: { title: string }) => <Section title={title} />,
}

function Section({ title }: { title: string }) {
  if (title === "breaks") throw new Error("cannot be drawn")
  return <p data-section>{title}</p>
}

vi.mock("@weeb/weeb-plugins/plugins/manager", () => ({ PluginManager: { getInstance: () => ({ get: () => plugin }) } }))
vi.mock("@/i18n/use-translations", () => ({ useTranslations: () => (key: string) => key }))
vi.mock("./PreviewSvgContainer", () => ({
  PreviewSvgContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

let root: Root
let host: HTMLElement

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})

const type = (title: string) =>
  act(async () =>
    root.render(
      <PreviewRenderer
        plugins={{ github: { enabled: true, sections: ["profile"], sectionConfigs: { profile: { title } } } }}
        pluginsOrder={["github"]}
        style="default"
        size="half"
      />
    )
  )
const arrive = () => act(async () => answer())
const section = () => host.querySelector("[data-section]")

it("keeps the card in place while an option changes", async () => {
  await type("a")
  expect(host.querySelector("[role=status]")).not.toBeNull()
  await arrive()
  const drawn = section()
  expect(drawn?.textContent).toBe("a")

  await type("ab")
  expect(host.querySelector("[role=status]")).toBeNull()
  expect(section()).toBe(drawn)
  await arrive()
  expect(section()).toBe(drawn)
  expect(drawn?.textContent).toBe("ab")
})

it("an answer to the option before does not count for the one of now", async () => {
  await type("a")
  const late = answer
  await type("ab")
  await act(async () => late())
  expect(section()).toBeNull()
  await arrive()
  expect(section()?.textContent).toBe("ab")
})

it("draws again a plugin that failed once the option that broke it changes", async () => {
  await type("breaks")
  await arrive()
  expect(host.textContent).toContain("pluginFailed")
  await type("fine")
  await arrive()
  expect(section()?.textContent).toBe("fine")
})
