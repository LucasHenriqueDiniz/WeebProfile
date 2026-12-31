// @vitest-environment jsdom
import { act, type ComponentProps } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { PluginCard } from "./PluginCard"

const nothing = () => {}

const props = (plugin: string): ComponentProps<typeof PluginCard> => ({
  plugin,
  state: { enabled: false, sections: [], sectionConfigs: {}, fields: {} },
  unlockedConfigs: new Set(),
  savingConfigs: new Set(),
  savedConfigs: new Set(),
  typedKeys: {},
  style: "default",
  missingConfigs: [],
  onToggleSection: nothing,
  onEssentialConfigChange: nothing,
  onEssentialConfigSave: async () => true,
  onUnlockConfig: nothing,
  onSetPluginRequiredField: nothing,
  onSetSections: nothing,
  onOpenSection: nothing,
  onBack: nothing,
})

function draw(plugin: string) {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(<PluginCard {...props(plugin)} />)
  return page.textContent ?? ""
}

beforeAll(setUpEnglish)

describe("the notices about what MyAnimeList blocks", () => {
  it("are above Last Activity and the favorites, once each, before anything is turned on", () => {
    const text = draw("myanimelist")
    expect(text.split("Favorites are not updating")).toHaveLength(2)
    expect(text).toContain("Since December 7, 2026")
    expect(text).toMatch(/Last activity is not updating.*Last Activity/)
    expect(text.indexOf("Manga Bar")).toBeLessThan(text.indexOf("Favorites are not updating"))
    expect(text.indexOf("Favorites are not updating")).toBeLessThan(text.indexOf("Anime Favorites"))
  })

  it("stays out of the other plugins", () => {
    expect(draw("anilist")).not.toContain("not updating")
  })
})

describe("a plugin that is coming soon", () => {
  const buttons = (plugin: string, onCard: string[] = []) => {
    const page = document.createElement("div")
    const card = props(plugin)
    page.innerHTML = renderToStaticMarkup(
      <PluginCard {...card} state={{ ...card.state, enabled: onCard.length > 0, sections: onCard }} />
    )
    return { page, sections: [...page.querySelectorAll<HTMLButtonElement>("li button[aria-pressed]")] }
  }

  it("says why, and lets no section onto a card nor asks for the account", () => {
    const { page, sections } = buttons("league_of_legends")
    expect(page.textContent).toContain("Coming soon: ")
    expect(sections.length).toBeGreaterThan(5)
    expect(sections.filter((button) => !button.disabled)).toEqual([])
    expect(page.textContent).not.toContain("Add all")
    expect(page.querySelector("input")).toBeNull()
  })

  it("lets what is already on a card leave it", () => {
    const { page, sections } = buttons("league_of_legends", ["ranked"])
    const free = sections.filter((button) => !button.disabled)
    expect(free.map((button) => button.getAttribute("aria-pressed"))).toEqual(["true"])
    expect(page.textContent).toContain("Take League of Legends off the card")
  })

  it("is not what happens to a plugin that is only suspended, or to any other", () => {
    for (const plugin of ["anilist", "steam"]) {
      const { page, sections } = buttons(plugin)
      expect(sections.filter((button) => button.disabled)).toEqual([])
      expect(page.textContent).toContain("Add all")
      expect(page.textContent).not.toContain("Coming soon")
    }
  })
})

describe("the key field of a plugin that is off", () => {
  afterEach(() => void vi.unstubAllGlobals())

  it("takes another value once unlocked", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    const save = vi.fn(async () => true)
    const page = document.createElement("div")
    const root = createRoot(page)
    const card = {
      ...props("github"),
      secretsPresence: { github: { pat: { exists: true } } },
      unlockedConfigs: new Set(["github.pat"]),
      onEssentialConfigSave: save,
      // The workspace keeps what is typed and hands it back.
      onEssentialConfigChange: (plugin: string, key: string, value: string) =>
        root.render(<PluginCard {...card} typedKeys={{ [`${plugin}.${key}`]: value }} />),
    }
    await act(async () => root.render(<PluginCard {...card} />))

    const field = page.querySelector<HTMLInputElement>('input[aria-label="GitHub Classic Token"]')!
    await act(async () => {
      // React tracks the value itself: the prototype's setter is the one it listens after.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "ghp_new")
      field.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await act(async () => page.querySelector<HTMLElement>('button[aria-label="Save GitHub Classic Token"]')!.click())
    expect(save.mock.calls).toEqual([["github", "pat", "ghp_new"]])
    await act(async () => root.unmount())
  })

  it("locks when the list of saved keys arrives after the card", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    const page = document.createElement("div")
    const root = createRoot(page)
    const card = props("github")
    const field = () => page.querySelector<HTMLInputElement>('input[aria-label="GitHub Classic Token"]')!

    await act(async () => root.render(<PluginCard {...card} secretsPresence={{}} />))
    expect(field().disabled).toBe(false)
    await act(async () => root.render(<PluginCard {...card} secretsPresence={{ github: { pat: { exists: true } } }} />))
    expect(field().disabled).toBe(true)
    expect(page.querySelector('button[aria-label="Unlock GitHub Classic Token"]')).not.toBeNull()
    await act(async () => root.unmount())
  })
})

describe("the Custom section", () => {
  afterEach(() => void vi.unstubAllGlobals())

  it("is the first of the stickers", () => {
    const page = document.createElement("div")
    page.innerHTML = renderToStaticMarkup(<PluginCard {...props("github")} />)
    expect(page.querySelector("li button")!.getAttribute("aria-label")).toContain("Custom")
  })

  it("opens its panel as it is added, and only then", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    const onToggleSection = vi.fn()
    const onOpenSection = vi.fn()
    const page = document.createElement("div")
    const root = createRoot(page)
    const card = { ...props("github"), onToggleSection, onOpenSection }
    const custom = () => page.querySelector<HTMLElement>("li button")!

    await act(async () => root.render(<PluginCard {...card} />))
    await act(async () => custom().click())
    expect(onToggleSection).toHaveBeenLastCalledWith("github", "custom")
    expect(onOpenSection.mock.calls).toEqual([["custom"]])

    await act(async () =>
      root.render(<PluginCard {...card} state={{ ...card.state, enabled: true, sections: ["custom"] }} />)
    )
    await act(async () => custom().click())
    expect(onToggleSection).toHaveBeenCalledTimes(2)
    expect(onOpenSection).toHaveBeenCalledTimes(1)
    await act(async () => root.unmount())
  })
})
