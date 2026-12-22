import { describe, expect, it } from "vitest"
import { LEGAL_TEXTS, type LegalText } from "@/lib/legal"

/** How many paragraphs and list items each section has: what a missed translation changes. */
const shape = (text: LegalText) =>
  text.sections.map((section) => section.body.map((block) => (typeof block === "string" ? 1 : [block.length])))

describe("the terms and the privacy policy", () => {
  it.each(["terms", "privacy"] as const)("say the same things in every language: %s", (page) => {
    expect(shape(LEGAL_TEXTS.pt[page])).toEqual(shape(LEGAL_TEXTS.en[page]))
    expect(shape(LEGAL_TEXTS.es[page])).toEqual(shape(LEGAL_TEXTS.en[page]))
  })
})
