// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { TemplateDetailClient } from "./TemplateDetailClient"

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null, loading: false }) }))
vi.mock("@/components/loading/PageWaiting", () => ({ default: () => null }))
vi.mock("./TemplatePreview", () => ({ TemplatePreview: () => null }))
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}))

let root: Root
let page: HTMLElement

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  await setUpEnglish()
  page = document.body.appendChild(document.createElement("div"))
  root = createRoot(page)
})
afterEach(async () => {
  await act(async () => root.unmount())
  page.remove()
  vi.unstubAllGlobals()
})

/** The page of a template, with what the API answers for it. */
async function open(id: string, answer: () => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(answer))
  await act(async () => root.render(<TemplateDetailClient templateId={id} />))
}
const keptOut = () => !!document.head.querySelector('meta[name="robots"][content="noindex"]')

describe("the page of a template that is not there", () => {
  it("stays out of search engines when the API says there is none, until the visitor leaves", async () => {
    await open("no-such-template", async () => Response.json({ error: "Template not found" }, { status: 404 }))
    expect(page.querySelector("h1")).not.toBeNull()
    expect(keptOut()).toBe(true)
    await act(async () => root.render(null))
    expect(keptOut()).toBe(false)
  })

  it.each([
    ["the API fails", "failing", async () => new Response(null, { status: 500 })],
    ["the network fails", "offline", async () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the template is private", "private", async () => Response.json({ error: "Unauthorized" }, { status: 401 })],
  ])("is not touched when %s", async (_, id, answer) => {
    await open(id, answer)
    expect(page.querySelector("h1")).not.toBeNull()
    expect(keptOut()).toBe(false)
  })
})
