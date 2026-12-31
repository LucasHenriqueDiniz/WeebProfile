import { describe, expect, it } from "vitest"
import { ink, luminance } from "./color"
import { draw, wrap } from "./test-helpers"

describe("ink", () => {
  it.each([
    ["#000", "#ffffff"],
    ["#7c3aed", "#ffffff"],
    // 3.0 against white is enough, a lighter gray is not
    ["#949494", "#ffffff"],
    ["#959595", "#14171f"],
    ["#ffd45c", "#14171f"],
    ["#fff", "#14171f"],
    ["#0000", "#ffffff"],
    ["#000000ff", "#ffffff"],
    ["red", "#14171f"],
    ["", "#14171f"],
    [undefined, "#14171f"],
    [12, "#14171f"],
  ])("on %s is %s", (color, expected) => {
    expect(ink(color)).toBe(expected)
  })

  it("is measured as WCAG measures light", () => {
    expect(luminance("#fff")).toBeCloseTo(1)
    expect(luminance("#000000")).toBe(0)
    expect(luminance("#ff0000")).toBeCloseTo(0.2126)
    expect(luminance("nope")).toBeUndefined()
  })

  it("is written by a drawing, of a variable or a setting", () => {
    const body = '<g fill="{{ink($c)}}" stroke="{{ink(dark)}}" style="color:{{ink(dark)}}">{{$c = #ffffff}}</g>'
    expect(draw(wrap(body), { values: { dark: "#000" } }).svg).toContain(
      '<g fill="#14171f" stroke="#ffffff" style="color:#ffffff"/>'
    )
  })

  it("is still a variable without a parenthesis", () => {
    expect(draw(wrap("<text>{{ink}}</text>"), { values: { ink: "blue" } }).svg).toContain("<text>blue</text>")
  })
})
