// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TemplateDetailClient } from "./TemplateDetailClient"

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null, loading: false }) }))
vi.mock("@/hooks/useDocumentTitle", () => ({ useDocumentTitle: () => {} }))
vi.mock("@/i18n/use-translations", () => ({ useTranslations: () => (key: string) => key }))
vi.mock("@/lib/plugins/i18n-helper", () => ({
  usePluginI18n: () => ({ tWithFallback: (_key: string, fallback: string) => fallback }),
}))
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  templateApi: { get: vi.fn(), like: vi.fn(), unlike: vi.fn() },
}))
vi.mock("@/components/loading/PageWaiting", () => ({ default: () => null }))
vi.mock("./TemplatePreview", () => ({ TemplatePreview: () => null }))
vi.mock("@/i18n/navigation", async () => {
  const React = await import("react")
  return {
    Link: React.forwardRef(({ href, children, ...rest }: any, ref: any) =>
      React.createElement("a", { ...rest, href, ref }, children)
    ),
  }
})

let root: Root | null = null
let container: HTMLDivElement

/** How many robots noindex metas are in the head right now (useNoIndex adds one). */
const noIndexMetas = () => document.head.querySelectorAll('meta[name="robots"][content="noindex"]').length

/** Opens the page for one template and lets its single public fetch settle. */
async function open(templateId: string) {
  container = document.createElement("div")
  root = createRoot(container)
  await act(async () => {
    root!.render(<TemplateDetailClient templateId={templateId} />)
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
}

async function close() {
  await act(async () => root?.unmount())
  root = null
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("fetch", vi.fn())
})

afterEach(async () => {
  await close()
  vi.unstubAllGlobals()
})

describe("TemplateDetailClient", () => {
  it("marks a missing template noindex only when the API answers 404", async () => {
    // The address of a template that does not exist (or was deleted): the API says 404.
    vi.mocked(fetch).mockImplementation(async () => Response.json({ error: "Not found" }, { status: 404 }))
    await open("nao-existe")
    expect(container.textContent).toContain("templateNotFound")
    expect(noIndexMetas()).toBe(1)
    await close()

    // A network failure says nothing about the template, so the page stays indexable.
    vi.mocked(fetch).mockImplementation(async () => {
      throw new TypeError("Failed to fetch")
    })
    await open("apagado")
    expect(container.textContent).toContain("templateNotFound")
    expect(noIndexMetas()).toBe(0)
    await close()

    // A server error is no answer about the template either.
    vi.mocked(fetch).mockImplementation(async () => new Response(null, { status: 500 }))
    await open("quebrado")
    expect(container.textContent).toContain("templateNotFound")
    expect(noIndexMetas()).toBe(0)
  })
})
