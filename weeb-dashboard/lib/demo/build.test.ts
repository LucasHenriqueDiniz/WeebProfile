import { describe, expect, it, vi } from "vitest"
import { isDemoBuild, noDemo } from "./build"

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

describe("noDemo", () => {
  const bundle = (id: string, renderedLength: number) =>
    ({ "index.js": { type: "chunk", modules: { [id]: { renderedLength } } } }) as never
  const run = (isDemo: boolean, files: never) => {
    const error = vi.fn()
    noDemo(isDemo).generateBundle.call({ error } as never, {} as never, files)
    return error
  }

  it("stops a production build that still has the demonstration", () => {
    expect(run(false, bundle("/repo/weeb-dashboard/lib/demo/start.ts", 10))).toHaveBeenCalledWith(
      expect.stringContaining("lib/demo/start.ts")
    )
  })

  it("lets a preview, and a build where it was dropped, go on", () => {
    expect(run(true, bundle("/repo/weeb-dashboard/lib/demo/start.ts", 10))).not.toHaveBeenCalled()
    expect(run(false, bundle("/repo/weeb-dashboard/lib/demo/session.ts", 0))).not.toHaveBeenCalled()
  })
})
