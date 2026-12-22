import { describe, expect, it } from "vitest"
import { stripInvalidXmlChars } from "./svg-markup"

describe("stripInvalidXmlChars", () => {
  it("drops references to characters XML refuses, in decimal and hex", () => {
    expect(stripInvalidXmlChars("<p>a&#x2;b&#2;c&#xB;d&#xD800;e&#xFFFE;f&#x110000;g&#0;h</p>")).toBe("<p>abcdefgh</p>")
  })

  it("keeps every other reference, and an escaped one", () => {
    const markup = "<p>&#x27;&#39;&#x9;&#10;&#xD;&#x1F600;&#65533; &amp;#x2;</p>"
    expect(stripInvalidXmlChars(markup)).toBe(markup)
  })

  it("drops the control characters but tab, line feed and carriage return", () => {
    const all = Array.from({ length: 0x20 }, (_, code) => String.fromCharCode(code)).join("")
    expect(stripInvalidXmlChars(`a${all}b\uFFFE\uFFFF\uFFFD`)).toBe("a\t\n\rb\uFFFD")
  })

  it("drops a surrogate without its pair and keeps the pair", () => {
    expect(stripInvalidXmlChars("\uDE00\uD83D\uDE00\uD83D")).toBe("\uD83D\uDE00")
  })
})
