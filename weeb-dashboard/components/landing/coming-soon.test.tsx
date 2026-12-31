import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it, vi } from "vitest"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { setUpEnglish } from "@/lib/test-i18n"
import { HeroChecks } from "./hero/HeroCopy"
import { PluginsShowcase } from "./PluginsShowcase"

vi.mock("@/i18n/navigation", () => ({ Link: ({ children }: { children: ReactNode }) => <span>{children}</span> }))

beforeAll(setUpEnglish)

const { league_of_legends: soon, ...usable } = PLUGINS_METADATA

describe("a plugin that is coming soon, on the landing page", () => {
  it("does not take the place of one that works in the album", () => {
    const pictures = renderToStaticMarkup(<PluginsShowcase />).matchAll(/src="\/previews\/([^/]+)\//g)
    const album = [...new Set([...pictures].map(([, plugin]) => plugin))]
    expect(album.sort()).toEqual(Object.keys(usable).sort())
  })

  it("is not in the numbers of the hero", () => {
    const sections = Object.values(usable).reduce((total, plugin) => total + plugin.sections.length, 0)
    const text = renderToStaticMarkup(<HeroChecks />)
    expect(text).toContain(`${Object.keys(usable).length} plugins`)
    expect(text).toContain(`${Math.floor(sections / 10) * 10}+`)
    expect(soon.sections.length).toBeGreaterThan(0)
  })
})
