// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { DEMO_ACCOUNT, demoApi } from "./api"

vi.mock("./compose", () => ({ composeCard: async (plugins: object[]) => `blob:${JSON.stringify(plugins)}` }))

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 400 })
  sessionStorage.clear()
})
afterEach(() => void vi.useRealTimers())

const ask = async (api: ReturnType<typeof demoApi>, method: string, path: string, body?: object) =>
  (await api(path, { method, body: body ? JSON.stringify(body) : null }))!.json()

const CARD = {
  name: "Sites",
  size: "half",
  style: "default",
  pluginsOrder: "websites",
  pluginsConfig: { websites: { enabled: true, sections: ["websites"], websites_items: [{ url: "one.dev" }] } },
}

it("has the cards made in the tab in the pages it opens, and gives another card another name", async () => {
  const first = demoApi("empty")
  const { svg } = await ask(first, "POST", "/api/svgs", CARD)
  await ask(first, "POST", `/api/svgs/${svg.id}/generate`)

  const opened = demoApi("empty")
  const found = await ask(opened, "GET", `/api/svgs/${svg.id}`)
  expect(found.svg).toMatchObject({ id: svg.id, name: "Sites", status: "completed" })
  // Drawn again: the first page's image goes away with it
  expect(found.svg.storageUrl).toContain("one.dev")
  expect(sessionStorage.getItem(DEMO_ACCOUNT)).not.toContain("blob:")

  const second = await ask(opened, "POST", "/api/svgs", CARD)
  expect(second.svg.id).not.toBe(svg.id)
})

it("goes on when the tab has no room for what was made", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("full")
  })
  const api = demoApi("empty")
  const { svg } = await ask(api, "POST", "/api/svgs", CARD)
  expect((await ask(api, "GET", `/api/svgs/${svg.id}`)).svg.id).toBe(svg.id)
  vi.restoreAllMocks()
})
