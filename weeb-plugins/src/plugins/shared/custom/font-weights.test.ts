import { describe, expect, it } from "vitest"
import { drawCustom } from "./draw"

const drawing = (body: string, root = "") =>
  drawCustom({ text: `<svg viewBox="0 0 100 100" ${root}>${body}</svg>`, values: {}, scope: "c_x" })

const weights = (body: string, root = "") => drawing(body, root).weights
const ALL = [400, 500, 600, 700]

describe("the weights of Poppins a drawing writes in", () => {
  it.each([
    ["", []],
    ["<rect/>", []],
    ["<text></text>", []],
    ["<text>\n  <tspan></tspan>\n</text>", []],
    ["<text>a</text>", [400]],
    ['<text font-weight="700">a</text>', [700]],
    ['<g font-weight="600"><text>a</text></g>', [600]],
    ['<g font-weight="600"><text font-weight="500">a</text></g>', [500]],
    ['<text font-weight="500">a<tspan font-weight="700">b</tspan></text>', [500, 700]],
    ['<text font-weight="700"><tspan font-weight="500">b</tspan></text>', [500]],
    ['<text font-weight="bold">a</text><text font-weight="normal">b</text>', [400, 700]],
    ['<text style="font-weight:700" font-weight="500">a</text>', [700]],
    ['<text style="font: italic 600 12px Poppins">a</text>', [600]],
    ['<text style="font: 12px/2 Poppins" font-weight="700">a</text>', [400]],
    ['<g font-weight="700"><text font-weight="inherit">a</text></g>', [700]],
    // An element that only lets its children through gives them nothing
    ['<a font-weight="700"><text>a</text></a>', [400]],
  ])("%s", (body, expected) => {
    expect(weights(body)).toEqual(expected)
  })

  it.each([
    [100, 400],
    [300, 400],
    [400, 400],
    [450, 500],
    [500, 500],
    [550, 600],
    [650, 700],
    [900, 700],
  ])("draws %d with %d", (asked, face) => {
    expect(weights(`<text font-weight="${asked}">a</text>`)).toEqual([face])
  })

  it.each([
    'font-weight="bolder"',
    'font-weight="lighter"',
    'font-weight="var(--w)"',
    'font-weight="heavy"',
    'font-weight="0"',
    'font-weight="1001"',
    'style="font-weight:calc(400 + 300)"',
    'style="font:var(--f)"',
  ])("counts all four for %s", (attribute) => {
    expect(weights(`<text ${attribute}>a</text>`)).toEqual(ALL)
  })

  it("counts every weight of a stylesheet", () => {
    const style = "<style>.big{font-weight:700}.mid{font: 500 12px Poppins}</style>"
    expect(weights(`${style}<text>a</text>`)).toEqual([400, 500, 700])
    expect(weights(`${style}<rect/>`)).toEqual([])
    expect(weights("<style>text{font-weight:inherit}</style><text>a</text>")).toEqual(ALL)
  })

  it("counts what an animation goes through", () => {
    const frames = "<style>@keyframes a{from{font-weight:500}to{font-weight:700}}</style>"
    expect(weights(`${frames}<text font-weight="500">a</text>`)).toEqual([500, 600, 700])
    expect(weights("<style>@keyframes a{to{font-weight:700}}</style><text>a</text>")).toEqual(ALL)
    const smil = '<animate attributeName="font-weight" values="600;700" dur="1s"/>'
    expect(weights(`<text font-weight="600">a${smil}</text>`)).toEqual([600, 700])
    const set = '<set attributeName="font-weight" to="700" begin="1s"/>'
    expect(weights(`<text>a${set}</text>`)).toEqual(ALL)
    const by = '<animate attributeName="font-weight" by="100" dur="1s"/>'
    expect(weights(`<text font-weight="700">a${by}</text>`)).toEqual(ALL)
  })

  it("follows a text drawn again where it is used", () => {
    const body = '<defs><text id="t">a</text></defs><g font-weight="700"><use href="#t"/></g>'
    expect(weights(body)).toEqual([400, 700])
    expect(weights('<symbol id="s"><text>a</text></symbol><use href="#s" font-weight="600"/><use href="#s"/>')).toEqual(
      [400, 600]
    )
    // A use of itself, and two of each other, end
    expect(
      weights('<g id="a"><text>a</text><use href="#a"/><use href="#b"/></g><g id="b"><use href="#a"/></g>')
    ).toEqual([400])
  })

  it.each([
    ['<text font-family="monospace">a</text>', []],
    ["<text font-family=\"'Courier New', monospace\">a</text>", []],
    ['<g style="font-family: serif"><text font-weight="700">a</text></g>', []],
    ['<text style="font: 700 12px Georgia">a</text>', []],
    // A font of the system's
    ['<text style="font: caption">a</text>', []],
    ['<text font-family="monospace, Poppins">a</text>', [400]],
    ['<g font-family="serif"><text font-family="Poppins">a</text></g>', [400]],
    ['<text font-family="inherit">a</text>', [400]],
    ['<text font-family="">a</text>', [400]],
    ['<text font-family="var(--f)">a</text>', [400]],
    ['<text font-family="monospace">a</text><text font-weight="600">b</text>', [600]],
    // A rule of a stylesheet outranks the attribute
    ['<style>text{font-family:Poppins}</style><text font-family="serif">a</text>', [400]],
    ['<text font-family="serif">a<set attributeName="font-family" to="Poppins"/></text>', [400]],
  ])("needs none for another font: %s", (body, expected) => {
    expect(weights(body)).toEqual(expected)
  })

  it("reads the root's own weight and font", () => {
    expect(weights("<text>a</text>", 'font-weight="600"')).toEqual([600])
    expect(weights("<text>a</text>", 'font-family="serif"')).toEqual([])
  })
})

describe("whether a drawing reads the card's theme", () => {
  it.each([
    '<rect fill="var(--default-color-highlight)"/>',
    '<rect fill="currentColor"/>',
    '<rect style="stroke: var( --default-color-muted, #000)"/>',
    "<style>rect{fill:currentcolor}</style>",
  ])("does: %s", (body) => {
    expect(drawing(body).usesTheme).toBe(true)
  })

  it.each(['<rect fill="#000"/>', '<rect fill="var(--mine)"/>', ""])("does not: %s", (body) => {
    expect(drawing(body).usesTheme).toBe(false)
  })
})
