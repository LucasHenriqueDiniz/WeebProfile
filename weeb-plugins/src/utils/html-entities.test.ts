import { describe, expect, it } from "vitest"
import { decodeHtmlEntities } from "./html-entities"

describe("decodeHtmlEntities", () => {
  it("decodes named, decimal and hexadecimal entities", () => {
    expect(decodeHtmlEntities("Guardian&#039;s &amp; &quot;caf&#xE9;&quot; &#128640;")).toBe('Guardian\'s & "café" 🚀')
  })

  // fromCodePoint throws on these, and one in a site's title took the whole card down
  it("leaves what stands for no character as it is", () => {
    expect(decodeHtmlEntities("a &#x110000; b &#99999999999; c &nothing; d &#12ab;")).toBe(
      "a &#x110000; b &#99999999999; c &nothing; d &#12ab;"
    )
  })
})
