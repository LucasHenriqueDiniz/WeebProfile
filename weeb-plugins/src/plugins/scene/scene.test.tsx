import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { fit, paragraph, textWidth, truncate, wrap } from "./lettering"
import { SceneCard, sceneCardHeight, sceneTiles, signRows } from "./pieces"
import { fetchSceneData, weeklyTotals } from "./services/fetchData"
import { getMockSceneData } from "./services/mock-data"
import type { SceneConfig, SceneData } from "./types"

const github = vi.hoisted(() => ({ fetchGithubData: vi.fn() }))
vi.mock("../github/services/fetchGithub", () => github)

const config = (extra: Partial<SceneConfig> = {}): SceneConfig => ({
  enabled: true,
  sections: ["scene_top", "scene_projects", "scene_languages"],
  username: "octocat",
  ...extra,
})
const withProjects = (count: number): SceneData => {
  const mock = getMockSceneData()
  return { ...mock, projects: Array.from({ length: count }, (_, i) => mock.projects[i % mock.projects.length]!) }
}

describe("letters as shapes", () => {
  it("cuts a long line inside the room it has", () => {
    const cut = truncate("body", 20, "A sentence that goes on for much longer than the sign", 120)
    expect(cut.endsWith("…")).toBe(true)
    expect(textWidth("body", 20, cut)).toBeLessThanOrEqual(120)
  })

  it("shrinks a name before cutting it", () => {
    const name = fit("title", 78, 40, "Hi, I'm Maximiliana", 600)
    expect(name.size).toBeLessThan(78)
    expect(name.text).toBe("Hi, I'm Maximiliana")
  })

  it("keeps every word when it wraps, and one sentence to a line when they fit", () => {
    expect(wrap("body", 20, "one two three four", 90, 9).join(" ")).toBe("one two three four")
    expect(paragraph("body", 20, "I make sites. And games.", 400, 2)).toEqual(["I make sites.", "And games."])
  })

  it("gives a character the font lacks its own room instead of dropping it", () => {
    expect(textWidth("title", 10, "桜")).toBe(10)
    expect(textWidth("title", 10, "constructor")).toBeGreaterThan(0)
  })
})

describe("the pieces", () => {
  it("shares the signs between rows without leaving one alone", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => signRows(n, 4))).toEqual([
      [1],
      [2],
      [3],
      [4],
      [3, 2],
      [3, 3],
      [4, 3],
      [4, 4],
    ])
    expect(signRows(0, 4)).toEqual([])
  })

  it.each([0, 1, 5, 8])("draws %i projects with the same size for every tile of a row", (count) => {
    const tiles = sceneTiles(config(), withProjects(count))
    expect(tiles).toHaveLength(count + 2)
    for (let i = 0; i < tiles.length; ) {
      const row = tiles.slice(i, i + tiles[i]!.columns!)
      expect(new Set(row.map((tile) => `${tile.columns} ${tile.width} ${tile.height}`)).size).toBe(1)
      i += row.length
    }
  })

  it("links each sign to its project and nothing to an address that is not http", () => {
    const data = withProjects(2)
    data.projects[1] = { ...data.projects[1]!, url: "javascript:alert(1)" }
    const tiles = sceneTiles(config({ scene_link: "https://me.dev" }), data)
    expect(tiles.map((tile) => tile.href)).toEqual(["https://me.dev/", "https://weebprofile.lucashdo.com/", "", ""])
  })

  it("draws a night only when the hour follows the page", () => {
    const names = (time: "auto" | "night") =>
      Object.keys(sceneTiles(config({ scene_time: time }), getMockSceneData())[0]!.variants!)
    expect(names("auto").sort()).toEqual(["dark", "narrow", "narrow-dark"])
    expect(names("night")).toEqual(["narrow"])
  })

  it("moves only for a reader who did not ask for less motion", () => {
    const svg = (animate: boolean) =>
      renderToStaticMarkup(sceneTiles(config({ scene_animate: animate }), getMockSceneData())[0]!.element)
    expect(svg(true).split("@media (prefers-reduced-motion:no-preference)")[0]).not.toContain("animation:")
    expect(svg(true)).toContain("animation:")
    expect(svg(false)).not.toContain("@keyframes")
  })

  it("puts what the user typed in the image as text, never as markup", () => {
    const markup = renderToStaticMarkup(
      <SceneCard config={config({ scene_title: '"><script>x</script>' })} data={getMockSceneData()} size="full" />
    )
    expect(markup).not.toContain("<script")
  })
})

describe("the card", () => {
  it.each(["half", "full"] as const)("is as tall as its drawing in %s", (size) => {
    const markup = renderToStaticMarkup(<SceneCard config={config()} data={getMockSceneData()} size={size} />)
    const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(markup)!
    const drawn = (Number(height) * (size === "full" ? 830 : 415)) / Number(width)
    expect(sceneCardHeight(config(), getMockSceneData(), size)).toBe(Math.ceil(drawn))
    // The card is an XML document: an <svg> without its namespace draws nothing there.
    expect(markup.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
  })

  it("is nothing without sections", () => {
    expect(sceneCardHeight(config({ sections: [] }), getMockSceneData(), "full")).toBe(0)
  })
})

describe("the data", () => {
  afterEach(() => github.fetchGithubData.mockReset())

  it("counts the weeks back from today and keeps every day in the total", () => {
    const days = Array.from({ length: 16 }, () => ({ count: 1 }))
    expect(weeklyTotals(days)).toEqual([2, 7, 7])
  })

  it("fails when GitHub leaves the contributions out, so the last good card stays", async () => {
    github.fetchGithubData.mockResolvedValue({ warnings: [{ type: "rate_limit", message: "rate limit" }] })
    await expect(fetchSceneData(config({ sections: ["scene_top"] }), false, { pat: "x" })).rejects.toThrow("rate limit")
  })

  it("does not ask GitHub for a scene of signs only", async () => {
    const data = await fetchSceneData(config({ sections: ["scene_projects"], scene_items: [] }))
    expect(github.fetchGithubData).not.toHaveBeenCalled()
    expect(data.weeks).toBeNull()
  })
})
