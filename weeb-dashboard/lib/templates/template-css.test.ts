import { describe, expect, it } from "vitest"
import { selfContainedCss } from "./template-css"

describe("selfContainedCss", () => {
  it.each([
    "#svg-main { border-radius: 12px; color: #ff00aa }",
    '.card { background: url("data:image/png;base64,iVBORw0KGgo=") }',
    ".card { background: url( DATA:image/png;base64,iVBORw0KGgo= ) }",
    ".card { fill: url(#gradient) }",
    '.card::before { content: "\\201C" }',
  ])("keeps %s as it was written", (css) => {
    expect(selfContainedCss(css)).toBe(css)
  })

  it.each([
    ".card { background: url(https://example.com/a.png) }",
    '.card { background: URL( "//example.com/a.png" ) }',
    ".card { background: url(/a.png) }",
    '@import "https://example.com/a.css";',
    "@font-face { font-family: x; src: url('https://example.com/a.woff2') }",
    '.card { background: image-set("https://example.com/a.png" 1x) }',
    '.card { background: -webkit-image-set("https://example.com/a.png" 1x) }',
    // The same things with CSS escapes, which a browser reads as the plain letters.
    ".card { background: \\75 rl(https://example.com/a.png) }",
    ".card { background: \\000075\\72l(https://example.com/a.png) }",
    ".card { background: u\\rl(https://example.com/a.png) }",
    '@\\69mport "https://example.com/a.css";',
    // A data URI earlier in the text does not cover for what comes after it.
    "/*url(data:*/.card{background:url(https://example.com/a.png)}",
    '.a { content: "url(data:" } .b { background: url(https://example.com/a.png) }',
  ])("gives back nothing for %s", (css) => {
    expect(selfContainedCss(css)).toBeNull()
  })

  it("has nothing to give for no CSS", () => {
    for (const css of [null, undefined, ""]) expect(selfContainedCss(css)).toBeNull()
  })
})
