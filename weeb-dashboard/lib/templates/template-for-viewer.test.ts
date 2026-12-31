import { describe, expect, it } from "vitest"
import { templateForViewer } from "./template-for-viewer"

const row = {
  id: "t1",
  userId: "user_author",
  svgId: "svg-1",
  name: "Mine",
  pluginsConfig: { github: { enabled: true, username: "author", sections: ["profile"] } },
  uiConfig: { terminalHeaderText: "author@home:~" },
}

const withDrawing = (drawing: string) => ({
  ...row,
  pluginsConfig: {
    github: {
      enabled: true,
      sections: ["custom"],
      sectionConfigs: { custom: { custom_design: "own", custom_svg: drawing, custom_fields: { sky: "#fff" } } },
    },
  },
})

const served = (template: { userId: string; pluginsConfig: unknown }) =>
  (templateForViewer(template, null).pluginsConfig as Record<string, any>).github.sectionConfigs

describe("templateForViewer", () => {
  it("returns the row whole to its owner", () => {
    expect(templateForViewer(row, "user_author")).toBe(row)
  })

  it("returns only the layout to anyone else, signed in or not", () => {
    for (const viewer of [null, "user_other"]) {
      expect(templateForViewer(row, viewer)).toEqual({
        id: "t1",
        name: "Mine",
        customCss: null,
        pluginsConfig: { github: { enabled: true, sections: ["profile"], sectionConfigs: {} } },
        uiConfig: {},
      })
    }
  })

  it("shares the CSS that needs nothing from elsewhere, and leaves any other with its author", () => {
    const own = { ...row, customCss: "#svg-main { border-radius: 12px }" }
    const remote = { ...row, customCss: "#svg-main { background: url(https://example.com/a.png) }" }

    expect(templateForViewer(own, null).customCss).toBe(own.customCss)
    expect(templateForViewer(remote, null).customCss).toBeNull()
    expect(templateForViewer(remote, "user_author").customCss).toBe(remote.customCss)
  })

  it("checks a drawing on the way out", () => {
    const template = withDrawing('<svg viewBox="0 0 415 100" onload="steal()"><text>kept</text></svg>')
    expect(served(template)).toEqual({
      custom: {
        custom_design: "own",
        custom_svg: '<svg viewBox="0 0 415 100"><text>kept</text></svg>',
        custom_fields: { sky: "#fff" },
      },
    })
    expect(template.pluginsConfig.github.sectionConfigs.custom.custom_svg).toContain("onload")
  })

  it("leaves out a drawing that fails, with its fields and design", () => {
    expect(served(withDrawing("not a drawing"))).toEqual({})
  })

  it("leaves an empty drawing as it is, which is what a list sends", () => {
    expect(served(withDrawing(""))).toEqual({
      custom: { custom_design: "own", custom_svg: "", custom_fields: { sky: "#fff" } },
    })
  })

  const withPhone = (drawing: string, narrow: string) => {
    const template = withDrawing(drawing)
    Object.assign(template.pluginsConfig.github.sectionConfigs.custom, { custom_svg_narrow: narrow })
    return template
  }
  const HOSTILE = '<svg viewBox="0 0 415 100" onload="steal()"><text>kept</text></svg>'
  const CLEAN = '<svg viewBox="0 0 415 100"><text>kept</text></svg>'

  it("checks the phone version too, and one that fails goes alone", () => {
    expect(served(withPhone(CLEAN, HOSTILE))).toEqual({
      custom: { custom_design: "own", custom_svg: CLEAN, custom_svg_narrow: CLEAN, custom_fields: { sky: "#fff" } },
    })
    expect(served(withPhone(CLEAN, "not a drawing"))).toEqual({
      custom: { custom_design: "own", custom_svg: CLEAN, custom_fields: { sky: "#fff" } },
    })
    expect(served(withPhone("not a drawing", CLEAN))).toEqual({})
  })
})
