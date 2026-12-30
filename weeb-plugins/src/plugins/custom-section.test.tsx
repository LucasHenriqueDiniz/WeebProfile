import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { getFontsForCard } from "../fonts/registry"
import { getMockGithubData } from "./github/services/mock-data"
import { PluginManager } from "./manager"
import { getMockMyAnimeListData } from "./myanimelist/services/mock-data"
import { getMockSteamData } from "./steam/services/mock-data"

const manager = PluginManager.getInstance()
const get = (name: string) => manager.get(name)!

const PLUGINS = [
  { name: "github", data: getMockGithubData, other: ["profile", "activity"] },
  { name: "myanimelist", data: async () => getMockMyAnimeListData(), other: ["statistics_simple", "anime_bar"] },
  { name: "steam", data: getMockSteamData, other: ["statistics", "top_games"] },
] as const

const card = (sections: readonly string[], extra: Record<string, unknown> = {}) => ({
  enabled: true,
  username: "someone",
  sections: [...sections],
  ...extra,
})

const CASES = PLUGINS.flatMap((plugin) =>
  (["half", "full"] as const).flatMap((size) =>
    (["default", "terminal"] as const).map((style) => ({ ...plugin, size, style }))
  )
)

describe.each(CASES)("a drawing in $name ($size, $style)", ({ name, data, other, size, style }) => {
  const [before, after] = other
  const height = async (sections: string[]) =>
    get(name).calculateHeight(card(sections, { size, style }) as never, (await data()) as never, size)

  const drawn = async () => {
    const config = card(["custom"], { size, style })
    const html = renderToStaticMarkup(<>{get(name).render(config as never, (await data()) as never)}</>)
    return { html, box: /<svg [^>]*width="(\d+)" height="(\d+)"/.exec(html)!.slice(1).map(Number) }
  }

  it("is drawn in a section of its own", async () => {
    const { html, box } = await drawn()
    expect(html).toContain(`<section id="${name}-custom"`)
    expect(box[0]).toBe(size === "full" ? 830 : 415)
    expect(html).toContain(`class="c-${name}`)
    expect(html.includes("--default-color-highlight:var(--terminal-color-highlight)")).toBe(style === "terminal")
    expect(html.includes("margin:0 -8px")).toBe(style === "terminal")
  })

  it("counts the drawing's height, alone and between two other sections", async () => {
    const { box } = await drawn()
    const terminal = style === "terminal"
    expect(await height(["custom"])).toBe(box[1]! + (terminal ? 8 : 0))
    // The terminal body's 8px are drawn once per card
    expect(await height([before, "custom", after])).toBe((await height([before, after])) + box[1]!)
  })
})

describe("the card's height", () => {
  const total = async (plugins: Record<string, string[]>, size: "half" | "full" = "half") => {
    const configs: Record<string, never> = {}
    const data: Record<string, never> = {}
    for (const [name, sections] of Object.entries(plugins)) {
      configs[name] = card(sections, { size }) as never
      data[name] = (await PLUGINS.find((plugin) => plugin.name === name)!.data()) as never
    }
    return manager.calculateTotalHeight(configs, data, size)
  }

  it("is exactly the drawing's when every plugin draws only one", async () => {
    expect(await total({ github: ["custom"] }, "full")).toBe(350)
    const aquarium = card(["custom"], { custom_design: "aquarium" })
    const data = (await getMockGithubData()) as never
    expect(manager.calculateTotalHeight({ github: aquarium as never }, { github: data }, "half")).toBe(281)
    expect(await total({ github: ["custom"], steam: ["custom"] })).toBe(
      (await total({ github: ["custom"] })) + (await total({ steam: ["custom"] }))
    )
  })

  it("has the 24px of margin with any other section", async () => {
    const drawing = await total({ github: ["custom"] })
    const steam = (await total({ steam: ["statistics"] })) - 24
    expect(await total({ github: ["custom"], steam: ["statistics"] })).toBe(drawing + steam + 24)
    expect(await total({ steam: ["statistics"], github: ["custom"] })).toBe(drawing + steam + 24)
  })
})

describe("getFontsForCard", () => {
  const drawing = { github: { enabled: true, sections: ["custom"] } }

  it("adds Poppins to a terminal card with a drawing", () => {
    expect(getFontsForCard("terminal", drawing)).toEqual([
      "jetbrainsmono-400",
      "jetbrainsmono-600",
      "poppins-400",
      "poppins-500",
      "poppins-600",
      "poppins-700",
    ])
  })

  it.each([
    ["a terminal card without one", "terminal", { github: { enabled: true, sections: ["profile"] } }],
    ["a disabled plugin", "terminal", { github: { enabled: false, sections: ["custom"] } }],
    ["no plugins", "terminal", undefined],
  ] as const)("adds nothing to %s", (_what, style, plugins) => {
    expect(getFontsForCard(style, plugins as never)).toEqual(["jetbrainsmono-400", "jetbrainsmono-600"])
  })

  it("does not repeat Poppins in the default style", () => {
    expect(getFontsForCard("default", drawing)).toHaveLength(4)
  })
})
