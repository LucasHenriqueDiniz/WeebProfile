import { describe, expect, it } from "vitest"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { PHONE_STICKERS, STICKER_HEIGHT, STICKER_SECTIONS, stickerImages } from "./album"
import { LANDING_PLUGINS } from "./landing-plugins"

describe("the home's album", () => {
  it("only asks for sections that have an example", () => {
    for (const [plugin, sections] of Object.entries(STICKER_SECTIONS))
      for (const section of sections)
        expect(SECTION_PREVIEWS[plugin]?.[section]?.default, `${plugin}/${section}`).toBeDefined()
  })

  it("leaves no sticker with a tiny card and the rest blank", () => {
    for (const plugin of LANDING_PLUGINS) {
      const height = stickerImages(plugin).reduce((sum, image) => sum + image.height, 0)
      expect(height, plugin).toBeGreaterThan(STICKER_HEIGHT * 0.8)
    }
  })

  it("has the phone's stickers among the platforms", () => {
    for (const plugin of PHONE_STICKERS) expect(LANDING_PLUGINS).toContain(plugin)
  })
})
