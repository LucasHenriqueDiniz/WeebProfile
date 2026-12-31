import { describe, expect, it } from "vitest"
import { withoutLargeContent } from "./large-content"

describe("withoutLargeContent", () => {
  it("blanks uploaded images and drawings wherever they are, and keeps the rest", () => {
    const config = {
      github: {
        custom_svg: "<svg/>",
        sectionConfigs: { custom: { custom_svg: "<svg/>", custom_design: "own", custom_fields: { sky: "#fff" } } },
      },
      websites: { websites_items: [{ url: "https://a.dev", image: "data:image/png;base64,AAAA" }] },
      odd: { custom_svg: null, count: 3 },
      phone: { custom_svg_narrow: "<svg/>", items: [{ custom_svg_narrow: "<svg/>" }] },
    }
    const before = structuredClone(config)

    expect(withoutLargeContent(config)).toEqual({
      github: {
        custom_svg: "",
        sectionConfigs: { custom: { custom_svg: "", custom_design: "own", custom_fields: { sky: "#fff" } } },
      },
      websites: { websites_items: [{ url: "https://a.dev", image: "" }] },
      odd: { custom_svg: null, count: 3 },
      phone: { custom_svg_narrow: "", items: [{ custom_svg_narrow: "" }] },
    })
    expect(config).toEqual(before)
  })
})
