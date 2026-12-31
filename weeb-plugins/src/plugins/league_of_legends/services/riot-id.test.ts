import { describe, expect, it } from "vitest"
import { parseRiotId } from "./riot-id"

describe("parseRiotId", () => {
  it.each([
    ["Faker#KR1", { name: "Faker", tag: "KR1" }],
    ["  Poro Snacks # BR1 ", { name: "Poro Snacks", tag: "BR1" }],
    ["페이커님#한국서버", { name: "페이커님", tag: "한국서버" }],
    ["Ünïcødé Ñame#12345", { name: "Ünïcødé Ñame", tag: "12345" }],
    // Copied from the client: unseen isolation marks come along.
    ["\u2066Faker\u2069#\u2066KR1\u2069", { name: "Faker", tag: "KR1" }],
  ])("reads %j", (typed, expected) => {
    expect(parseRiotId(typed)).toEqual(expected)
  })

  it.each([
    "",
    "Faker",
    "#KR1",
    "Faker#",
    "ab#KR1",
    "Faker#KR",
    "Faker#ABCDEF",
    "a".repeat(17) + "#KR1",
    "a#b#KR1",
    undefined,
    42,
  ])("refuses %j, saying the format", (typed) => {
    expect(() => parseRiotId(typed)).toThrow(/^League of Legends: .*Name#TAG/)
  })
})
