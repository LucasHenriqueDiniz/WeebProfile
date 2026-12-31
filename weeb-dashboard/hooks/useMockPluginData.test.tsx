// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, it } from "vitest"
import { useMockPluginData } from "./useMockPluginData"
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

async function preview(plugins: Parameters<typeof useMockPluginData>[0]["plugins"], style?: "default" | "terminal") {
  let result: ReturnType<typeof useMockPluginData> | undefined
  function Probe() {
    result = useMockPluginData({ plugins, style })
    return null
  }
  const root = createRoot(document.createElement("div"))
  await act(async () => root.render(<Probe />))
  // State set inside act() reaches the hook when that act() ends: one short one at a time.
  while (result!.loading) await act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)))
  act(() => root.unmount())
  return result!.data
}

const league = {
  league_of_legends: {
    enabled: true,
    sections: ["ranked", "match_history"],
    riot_id: "PoroSnacks#BR1",
    sectionConfigs: { ranked: { ranked_champion: "Lux" } },
  },
}

it("previews the section options that change what is read", async () => {
  const data = await preview(league)
  expect(data.league_of_legends.rankedChampion.id).toBe("Lux")
})

it("reads the pictures the terminal draws when the card is one", async () => {
  const data = await preview(league, "terminal")
  const kinds = new Set(Object.keys(data.league_of_legends.images).map((key) => key.split(":")[0]))
  expect([...kinds]).toEqual(["icon"])
})
