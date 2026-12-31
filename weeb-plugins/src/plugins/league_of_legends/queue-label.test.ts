import type { ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { leagueOfLegendsPlugin } from "./index"
import { resolveOptions } from "./options"
import { mockBase } from "./services/mock-data"
import { rankedLines } from "./terminal-lines"

const unranked = { ...mockBase(), ranks: [] }
const config = (over: Record<string, unknown>) =>
  ({ enabled: true, sections: ["ranked"], size: "half", riot_id: "PoroSnacks#BR1", ...over }) as never

const terminalQueue = (over: Record<string, unknown>) =>
  rankedLines(unranked, resolveOptions(config(over))).find((line) => line.label === "Queue")?.value

const drawn = (over: Record<string, unknown>) =>
  renderToStaticMarkup(leagueOfLegendsPlugin.render(config(over), unranked as never) as ReactElement)

describe("the queue a player with no rank is shown under", () => {
  it.each(["banner", "emblem"])("says Ranked on the %s, whose dots mix Solo and Flex", (ranked_style) => {
    const html = drawn({ ranked_style })
    expect(html).toContain(">Ranked</span>")
    expect(html).not.toContain("Solo/Duo")
  })

  it("says Ranked in the terminal", () => {
    expect(terminalQueue({ style: "terminal" })).toBe("Ranked")
  })

  it("keeps the queue asked for", () => {
    expect(terminalQueue({ style: "terminal", ranked_queue: "solo" })).toBe("Solo/Duo")
    expect(drawn({ ranked_queue: "flex" })).toContain(">Flex</span>")
  })
})
