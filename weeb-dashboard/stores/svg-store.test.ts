import { beforeEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({ list: vi.fn(), get: vi.fn() }))
vi.mock("@/lib/api", () => ({ svgApi: api }))

// What browsers give one origin, counted in characters.
const QUOTA = 5_000_000
const stored = new Map<string, string>()
vi.stubGlobal("localStorage", {
  getItem: (key: string) => stored.get(key) ?? null,
  removeItem: (key: string) => void stored.delete(key),
  setItem: (key: string, value: string) => {
    if (value.length > QUOTA) throw new DOMException("exceeded the quota", "QuotaExceededError")
    stored.set(key, value)
  },
})

const { useSvgStore } = await import("./svg-store")

/** A card with the most the websites plugin takes: 12 sites, each with its own 80 KB thumbnail. */
const cardWithUploads = (id: string) => ({
  id,
  name: id,
  pluginsConfig: {
    websites: {
      enabled: true,
      sections: ["websites"],
      sectionConfigs: {
        websites: {
          websites_items: Array.from({ length: 12 }, (_, i) => ({
            url: `https://site-${i}.dev`,
            image: `data:image/jpeg;base64,${"A".repeat(106_000)}`,
          })),
        },
      },
    },
  },
})

beforeEach(() => {
  stored.clear()
  useSvgStore.setState(useSvgStore.getInitialState(), true)
  api.get.mockImplementation(async (id: string) => ({ svg: cardWithUploads(id) }))
})

describe("cards with uploaded images", () => {
  // Every card opened went to localStorage whole, twice. Past the quota the write threw
  // inside getSvg, which answered null: the page said the card was not there.
  it("opens one after another, however much their images add up to", async () => {
    const ids = ["a", "b", "c", "d", "e"]
    api.list.mockResolvedValue({ svgs: ids.map(cardWithUploads) })
    await useSvgStore.getState().fetchSvgs()

    for (const id of ids) {
      expect((await useSvgStore.getState().getSvg(id))?.id).toBe(id)
    }
    expect(useSvgStore.getState().svgsError).toBeNull()
  })

  it("keeps the images out of the browser's storage and in the card being edited", async () => {
    api.list.mockResolvedValue({ svgs: [cardWithUploads("a")] })
    await useSvgStore.getState().fetchSvgs()
    await useSvgStore.getState().getSvg("a")

    const inStorage = stored.get("svg-storage") ?? ""
    expect(inStorage.includes("https://site-11.dev")).toBe(true)
    expect(inStorage.includes("data:image")).toBe(false)
    expect(JSON.stringify(useSvgStore.getState().getSvgSync("a"))).toHaveLength(
      JSON.stringify(cardWithUploads("a")).length
    )
  })
})
