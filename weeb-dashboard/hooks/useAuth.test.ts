import { describe, expect, it } from "vitest"
import { seemsSignedIn } from "./useAuth"

describe("who the bar expects before Clerk answers", () => {
  it.each([
    ["", false],
    ["__client_uat=0", false],
    ["theme=dark; __client_uat_AbC-1=0", false],
    ["__client_uat=1766500000", true],
    ["a=1; __client_uat_AbC-1=1766500000; b=2", true],
    ["not__client_uat=1766500000", false],
  ])("%s", (cookies, expected) => {
    expect(seemsSignedIn(cookies)).toBe(expected)
  })
})
