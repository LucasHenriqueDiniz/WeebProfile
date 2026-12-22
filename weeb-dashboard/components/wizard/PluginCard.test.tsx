// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { PluginCard } from "./PluginCard"

const nothing = () => {}

function draw(plugin: string) {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(
    <PluginCard
      plugin={{ name: plugin }}
      state={{ enabled: false, sections: [], sectionConfigs: {}, fields: {} }}
      unlockedConfigs={new Set()}
      savingConfigs={new Set()}
      savedConfigs={new Set()}
      essentialConfigs={{}}
      style="default"
      missingConfigs={[]}
      onTogglePlugin={nothing}
      onToggleSection={nothing}
      onEssentialConfigChange={nothing}
      onEssentialConfigSave={async () => {}}
      onUnlockConfig={nothing}
      onSetPluginRequiredField={nothing}
      onSetSectionConfig={nothing}
      onSetPluginSections={nothing}
    />
  )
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
