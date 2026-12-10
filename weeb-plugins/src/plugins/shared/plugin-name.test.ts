import { describe, expect, it } from "vitest"
import { PluginManager } from "../manager"
import { LEGACY_PLUGIN_NAMES, isWellFormedPluginName, pluginNameForms } from "./plugin-name"

describe("plugin names", () => {
  it("every registered plugin has a snake_case name, apart from the legacy ones", () => {
    const names = PluginManager.getInstance()
      .getAll()
      .map((plugin) => plugin.name)
    const malformed = names.filter((name) => !isWellFormedPluginName(name) && !LEGACY_PLUGIN_NAMES.includes(name))
    expect(malformed).toEqual([])
  })

  it("accepts snake_case and refuses what cannot become an identifier or a stable key", () => {
    for (const name of ["steam", "github_repo", "wow_forever", "codeforces2"]) {
      expect(isWellFormedPluginName(name), name).toBe(true)
    }
    for (const name of ["my-plugin", "GitHub", "16personalities", "_steam", "steam_", "github__repo", ""]) {
      expect(isWellFormedPluginName(name), name).toBe(false)
    }
  })

  it("derives the identifier forms the registered plugins already use", () => {
    expect(pluginNameForms("github_repo")).toEqual({
      name: "github_repo",
      camel: "githubRepo",
      pascal: "GithubRepo",
      title: "Github Repo",
    })
    expect(pluginNameForms("steam").camel).toBe("steam")
    expect(() => pluginNameForms("my-plugin")).toThrow()
  })
})
