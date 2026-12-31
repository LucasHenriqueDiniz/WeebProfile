import { describe, expect, it } from "vitest"
import { drawCustom } from "./draw"

const natural = (viewBox: string) => drawCustom({ text: `<svg viewBox="${viewBox}"/>`, values: {}, scope: "c_x" })

describe("a drawing with no width asked for", () => {
  it.each([
    ["0 0 415 190", 415, 190],
    ["0 0 122.4 46", 122, 46],
    ["0 0 122.6 46", 123, 46],
    ["0 0 2000 400", 830, 166],
    ["0 0 0.2 1", 1, 5],
    ["10 10 {{1 + 99}} 46", 100, 46],
  ])("has the size of its viewBox %s", (viewBox, width, height) => {
    const drawing = natural(viewBox)
    expect([drawing.width, drawing.height]).toEqual([width, height])
    expect(drawing.svg).toContain(`width="${width}" height="${height}"`)
    expect(drawing.svg).toContain(`width:${width}px!important`)
  })

  it("is shown at the width that is asked for", () => {
    const drawing = drawCustom({ text: '<svg viewBox="0 0 100 50"/>', values: {}, scope: "c_x", width: 415 })
    expect([drawing.width, drawing.height]).toEqual([415, 208])
  })

  it.each([0, -1, NaN, Infinity])("still refuses a width of %s", (width) => {
    expect(() => drawCustom({ text: '<svg viewBox="0 0 1 1"/>', values: {}, scope: "c_x", width })).toThrow("width")
  })
})
