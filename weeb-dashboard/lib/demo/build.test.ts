import { describe, expect, it } from "vitest"
import { isDemoBuild } from "./build"

describe("the builds that carry the demonstration", () => {
  it("are the preview deploys and the dev server", () => {
    expect(isDemoBuild("build", { CF_PAGES: "1", CF_PAGES_BRANCH: "visual/panel" })).toBe(true)
    expect(isDemoBuild("serve", {})).toBe(true)
  })

  it("are never production, a manual deploy or a build whose branch is unknown", () => {
    expect(isDemoBuild("build", { CF_PAGES: "1", CF_PAGES_BRANCH: "main" })).toBe(false)
    expect(isDemoBuild("build", {})).toBe(false)
    expect(isDemoBuild("build", { CF_PAGES: "1" })).toBe(false)
    expect(isDemoBuild("build", { CF_PAGES_BRANCH: "visual/panel" })).toBe(false)
  })
})
