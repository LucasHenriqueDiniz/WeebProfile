import { describe, expect, it } from "vitest"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { hasOptions, optionsOf } from "./SectionOptionsForm"

describe("optionsOf", () => {
  it.each([
    ["league_of_legends", "ranked", "riot_id"],
    ["chess", "profile", "username"],
    ["wow_forever", "character", "character"],
  ])("%s: leaves the account's field to the account", (plugin, section, field) => {
    const declared = (PLUGINS_METADATA as Record<string, any>)[plugin].sections.find((s: any) => s.id === section)
    expect(declared.configOptions.map((o: any) => o.key)).toContain(field)
    expect(optionsOf(plugin, section).map((o) => o.key)).not.toContain(field)
    expect(hasOptions(plugin, section)).toBe(true)
  })
})
