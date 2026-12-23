// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"

let systemIsDark: boolean
let listeners: Array<() => void>

/** The store as a page that opens now loads it, with what an earlier visit saved. */
async function open(saved?: "light" | "dark" | "system") {
  if (saved) localStorage.setItem("theme-storage", JSON.stringify({ state: { theme: saved }, version: 0 }))
  return (await import("./theme-store")).useThemeStore
}

function systemTurns(theme: "light" | "dark") {
  systemIsDark = theme === "dark"
  for (const listener of listeners) listener()
}

const drawn = () => document.documentElement.className

beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
  document.documentElement.className = ""
  systemIsDark = false
  listeners = []
  window.matchMedia = (() => ({
    get matches() {
      return systemIsDark
    },
    addEventListener: (_: string, listener: () => void) => listeners.push(listener),
  })) as unknown as typeof window.matchMedia
})

describe("when the system changes theme", () => {
  it("keeps a fixed theme picked after the system one", async () => {
    const store = await open()
    store.getState().setTheme("system")
    store.getState().setTheme("light")
    systemTurns("dark")

    expect(drawn()).toBe("light")
    expect(store.getState()).toMatchObject({ theme: "light", resolvedTheme: "light" })
  })

  it("follows it when an earlier visit chose the system", async () => {
    const store = await open("system")
    expect(drawn()).toBe("light")
    systemTurns("dark")

    expect(drawn()).toBe("dark")
    expect(store.getState()).toMatchObject({ theme: "system", resolvedTheme: "dark" })
  })

  it("keeps the fixed theme another tab saved meanwhile", async () => {
    const store = await open("system")
    localStorage.setItem("theme-storage", JSON.stringify({ state: { theme: "light" }, version: 0 }))
    systemTurns("dark")

    expect(drawn()).toBe("light")
    expect(store.getState()).toMatchObject({ theme: "light", resolvedTheme: "light" })
    expect(localStorage.getItem("theme-storage")).toContain('"light"')
  })

  it("tells the components, which read the resolved theme", async () => {
    const store = await open()
    const seen: string[] = []
    store.subscribe(({ resolvedTheme }) => seen.push(resolvedTheme))
    systemTurns("dark")

    expect(seen.at(-1)).toBe("dark")
  })

  it("follows it again after going back to the system, with one listener", async () => {
    const store = await open("dark")
    store.getState().setTheme("system")
    store.getState().setTheme("system")
    expect(drawn()).toBe("light")
    systemTurns("dark")

    expect(drawn()).toBe("dark")
    expect(listeners).toHaveLength(1)
  })
})
