import { describe, expect, it } from "vitest"
import { drawingFields, drawingUse } from "./template"

describe("drawingFields", () => {
  it("gives one per name, in order, and never throws", () => {
    const text = '{{$b = @followers}} {{$a "Á “b”" = 1}} {{$b = 2}} {{$broken "x}} {{#x}} {{1 +}} {{$use}}'
    expect(drawingFields(text).map((field) => [field.name, field.type])).toEqual([
      ["b", "data"],
      ["a", "number"],
    ])
  })
})

describe("drawingUse", () => {
  const use = drawingUse(
    "{{#languages $fish}}{{name}} {{i}} {{total}}{{/}}{{$fish = 5}}{{langs.3.score}}{{#top 3}}{{/}}" +
      "{{#favorites}}{{/}}{{#repeat round(percent / 10)}}{{/}}{{$n = @contributions}}{{games.7.name|4}}{{width(title, 2)}}"
  )

  it("names everything it reads", () => {
    expect([...use.names].sort()).toEqual(
      ["contributions", "favorites", "games", "langs", "languages", "name", "percent", "title", "top"].sort()
    )
    expect([...use.fields("langs")]).toEqual(["score"])
    expect([...use.fields("favorites")]).toEqual([])
  })

  it("says how many items of a list it draws", () => {
    expect(use.items("languages")).toBe(5)
    expect(use.items("top")).toBe(3)
    expect(use.items("langs")).toBe(3)
    expect(use.items("games")).toBe(7)
    expect(use.items("favorites")).toBe(Infinity)
    expect(use.items("unused")).toBe(0)
  })

  it("tells a field of an item from a variable of the same name", () => {
    const items = { favorites: ["title", "episodes"], languages: ["name", "percent"] }
    const read = (text: string) => {
      const { names, fields } = drawingUse(text, {}, items)
      return [[...names].sort(), [...fields("favorites")].sort()]
    }
    expect(read("{{episodes}}{{#favorites}}{{title}}{{/}}")).toEqual([["episodes", "favorites"], ["title"]])
    expect(read("{{#favorites}}{{episodes}}{{/}}")).toEqual([["favorites"], ["episodes"]])
    expect(read("{{#favorites}}{{#repeat episodes}}{{login}}{{/}}{{/}}")).toEqual([
      ["favorites", "login"],
      ["episodes"],
    ])
    expect(read("{{#favorites}}{{#languages}}{{episodes}}{{name}}{{/}}{{/}}")).toEqual([
      ["favorites", "languages"],
      ["episodes"],
    ])
    expect(read("{{favorites.2.episodes}}{{favorites.1.title}}")).toEqual([["favorites"], ["episodes", "title"]])
    expect(read("{{#favorites}}{{/}}{{title}}")).toEqual([["favorites", "title"], []])
    expect(read("{{#favorites}}{{$n = @episodes}}{{/}}")).toEqual([["episodes", "favorites"], []])
  })

  it("takes the person's number and data choices", () => {
    const text = "{{$n = 2}}{{#list $n}}{{/}}{{$d = @a}}{{#more n * 2}}{{/}}"
    const mine = drawingUse(text, { n: 9, d: "@b" })
    expect(mine.items("list")).toBe(9)
    expect(mine.items("more")).toBe(Infinity)
    expect(drawingUse("{{$n = 2}}{{#list $n * 2 + 1}}{{/}}", { n: 9 }).items("list")).toBe(19)
    expect(drawingUse("{{$n = 2}}{{#list 1 - $n}}{{/}}").items("list")).toBe(0)
    expect(mine.names.has("a") && mine.names.has("b")).toBe(true)
  })
})
