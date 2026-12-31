import { describe, expect, it } from "vitest"
import { flattenSectionConfigs } from "./flatten-config"

describe("flattenSectionConfigs", () => {
  it.each([
    ["chess", "username", "profile"],
    ["wow_forever", "character", "character"],
    ["league_of_legends", "riot_id", "ranked"],
    ["16personalities", "personality_url", "personality"],
  ])("keeps %s's %s when the section saved it empty", (plugin, field, section) => {
    const flat = flattenSectionConfigs(plugin, { [field]: "mine", sectionConfigs: { [section]: { [field]: "" } } })
    expect(flat[field]).toBe("mine")
  })

  it("keeps the account's field over another value typed in a section", () => {
    const flat = flattenSectionConfigs("chess", { username: "mine", sectionConfigs: { profile: { username: "old" } } })
    expect(flat.username).toBe("mine")
  })

  it("takes the section's value when the account has none", () => {
    const flat = flattenSectionConfigs("chess", { username: "", sectionConfigs: { profile: { username: "old" } } })
    expect(flat.username).toBe("old")
  })

  it("lets a section's choice win everywhere else, false and 0 included", () => {
    const flat = flattenSectionConfigs("github", {
      enabled: true,
      theme: "root",
      show: true,
      max: 5,
      sectionConfigs: { a: { theme: "section", show: false, max: 0 }, b: { theme: "" } },
      fields: { show: "" },
    })
    expect(flat).toEqual({ enabled: true, theme: "section", show: false, max: 0 })
  })

  it("leaves a config without section options as it is", () => {
    const config = { enabled: true }
    expect(flattenSectionConfigs("chess", config)).toBe(config)
  })
})
