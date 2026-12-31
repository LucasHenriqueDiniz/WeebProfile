import { describe, expect, it } from "vitest"
import { MAX_ITEM_IMAGE_BYTES } from "../../../utils/image-data-uri"
import { drawCustom } from "./draw"
import { drawingUse } from "./template"

const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
const OWN = `data:image/png;base64,${PIXEL}`
const FETCHED = "data:image/jpeg;base64,AAAA"
/** A PNG by its first bytes, larger than a picture of a list may be. */
const HEAVY = `data:image/png;base64,iVBORw0KGgo${"A".repeat((MAX_ITEM_IMAGE_BYTES * 4) / 3)}AA==`

const TEXT =
  '<svg viewBox="0 0 10 10">{{$picture = @image}}<image href="{{$picture}}"/><rect fill="{{$picture}}"/></svg>'

const drawn = (picture: unknown, text = TEXT) =>
  drawCustom({
    text,
    values: { image: FETCHED, other: "data:image/png;base64,BBBB" },
    fields: picture === undefined ? {} : { picture: picture as string },
    scope: "c_x",
  }).svg

const imageOf = (svg: string) => /<image(?: href="([^"]*)")?\/>/.exec(svg)![1]

describe("a setting that starts as a variable", () => {
  it("takes another variable", () => {
    expect(imageOf(drawn("@other"))).toBe("data:image/png;base64,BBBB")
  })

  it.each(["#f00", "#ff0000", "#ff0000cc"])("takes the color %s", (color) => {
    expect(drawn(color)).toContain(`<rect fill="${color}"/>`)
    // A color is not an address: the image goes without one
    expect(imageOf(drawn(color))).toBeUndefined()
  })

  it("takes a picture the person uploaded", () => {
    expect(imageOf(drawn(OWN))).toBe(OWN)
  })

  it.each([
    ["a name of no variable", "@nothing"],
    ["a color by name", "red"],
    ["a broken color", "#12"],
    ["a text", "Hello"],
    ["an address", "https://evil.example/x.png"],
    ["an SVG", "data:image/svg+xml;base64,PHN2Zy8+"],
    ["bytes that are not the type it says", "data:image/png;base64,AAAA"],
    ["a picture too large", HEAVY],
    ["a number", 3],
  ])("keeps the declared one for %s", (_what, value) => {
    expect(imageOf(drawn(value))).toBe(FETCHED)
  })

  it("puts an uploaded picture only where a picture may go", () => {
    const text =
      '<svg viewBox="0 0 10 10">{{$picture = @image}}<use href="{{$picture}}"/><a href="{{$picture}}"><rect fill="url({{$picture}})" style="fill:url({{$picture}})"/></a><style>rect{background-image:url({{$picture}})}</style></svg>'
    expect(drawn(OWN, text)).not.toContain("base64")
  })

  it("asks for no data a person's own color or picture replaces", () => {
    for (const picture of ["#fff", OWN]) expect([...drawingUse(TEXT, { picture }).names]).toEqual([])
    expect([...drawingUse(TEXT, { picture: "red" }).names]).toEqual(["image"])
    expect([...drawingUse(TEXT, { picture: "@other" }).names].sort()).toEqual(["image", "other"])
    expect([...drawingUse(TEXT).names]).toEqual(["image"])
  })
})
