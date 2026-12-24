import { describe, expect, it } from "vitest"
import { barOf, barsKept, shapeOf } from "./shape"

describe("the shape of the page that is coming", () => {
  it.each([
    ["/", "home"],
    ["/plugins", "plugins"],
    ["/templates", "templates"],
    ["/templates/abc", "template"],
    ["/login", "sign-in"],
    ["/login/sso-callback", "sign-in"],
    ["/signup", "sign-up"],
    ["/dashboard", "cards"],
    ["/dashboard/settings", "settings"],
    ["/dashboard/preview", "github"],
    ["/dashboard/new", "new-card"],
    ["/dashboard/new/profile", "new-card"],
    ["/dashboard/new/repository", "new-card"],
    ["/dashboard/3f2a", "card"],
    ["/dashboard/3f2a/edit", "editor"],
    ["/terms", "text"],
    ["/nothing/here", "lost"],
  ])("%s is %s", (pathname, shape) => {
    expect(shapeOf(pathname)).toBe(shape)
  })

  it("knows an account with no cards", () => {
    expect(shapeOf("/dashboard", false)).toBe("first-card")
  })
})

describe("the bars that stay", () => {
  it("keeps the top one between the site and the panel, except on a phone", () => {
    expect(barsKept("site", "panel")).toEqual({ top: true, phoneTop: false, phoneBottom: false })
    expect(barsKept("panel", "panel")).toEqual({ top: true, phoneTop: false, phoneBottom: true })
    expect(barsKept("site", "site")).toEqual({ top: true, phoneTop: true, phoneBottom: false })
  })

  it("draws them on the first page and around the editor, whose bar is another", () => {
    expect(barsKept(null, barOf("home"))).toEqual({ top: false, phoneTop: false, phoneBottom: false })
    expect(barsKept("panel", "editor")).toEqual({ top: false, phoneTop: false, phoneBottom: false })
    expect(barsKept("editor", "panel")).toEqual({ top: false, phoneTop: false, phoneBottom: false })
  })
})
