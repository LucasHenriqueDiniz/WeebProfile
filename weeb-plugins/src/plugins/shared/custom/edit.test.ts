import { describe, expect, it } from "vitest"
import { bakeFields, drawingTags, findDrawing, pictureFields, setFieldValue } from "./edit"
import { drawingFields, type FieldValues } from "./template"
import { draw } from "./test-helpers"

const svg = (body: string) => `<svg viewBox="0 0 415 100">${body}</svg>`

const fieldsOf = (text: string) => Object.fromEntries(drawingFields(text).map((field) => [field.name, field]))

describe("setFieldValue", () => {
  it.each([
    ['{{$title "Título da seção" = Olá}}', '{{$title "Título da seção" = Novo}}'],
    ["{{$title “Céu à noite” = Olá}}", "{{$title “Céu à noite” = Novo}}"],
    ['{{  $title   "Say “hi”"   =   Old   }}', '{{  $title   "Say “hi”"   =   Novo   }}'],
    ["{{$title=Old}}", "{{$title=Novo}}"],
    ['{{$title "T" =}}', '{{$title "T" =Novo}}'],
    ['{{$title "T" = }}', '{{$title "T" = Novo}}'],
    ['{{$title "T"\n  = Old\n}}', '{{$title "T"\n  = Novo\n}}'],
  ])("rewrites only the value of %j", (before, after) => {
    expect(setFieldValue(svg(before), "title", "Novo")).toBe(svg(after))
  })

  it("rewrites the first declaration and leaves the reads and the second one", () => {
    const text = svg('{{$a = 1}}<text>{{$a}}</text>{{$a "Again" = 2}}{{$ab = 3}}')
    expect(setFieldValue(text, "a", "9")).toBe(svg('{{$a = 9}}<text>{{$a}}</text>{{$a "Again" = 2}}{{$ab = 3}}'))
  })

  it("is the same text when the name is not declared", () => {
    const text = svg("<text>{{$a}} {{followers}}</text>{{$b = 1}}")
    expect(setFieldValue(text, "a", "2")).toBe(text)
    expect(setFieldValue(text, "c", "2")).toBe(text)
  })

  it("takes braces and line breaks out, and keeps 200 characters", () => {
    expect(setFieldValue("{{$a = x}}", "a", " one {{two}}\r\nthree\n}} ")).toBe("{{$a = one two three}}")
    expect(fieldsOf(setFieldValue("{{$a = x}}", "a", "é".repeat(300))).a!.value).toBe("é".repeat(200))
  })

  it.each(["2024", "#fff", "@followers", "-1.5"])("keeps a text field a text with %j", (value) => {
    const written = setFieldValue(svg("{{$a = x}}<text>{{$a}}</text>"), "a", value)
    expect(fieldsOf(written).a).toMatchObject({ type: "text", value })
    expect(draw(written).svg).toContain(`>${value}</text>`)
    // And can be changed again
    expect(fieldsOf(setFieldValue(written, "a", "y")).a).toMatchObject({ type: "text", value: "y" })
  })

  it("writes a number without an exponent", () => {
    for (const [given, written] of [
      ["1e3", "1000"],
      ["0.0000001", "0.0000001"],
      ["1e21", "1000000000000000000000"],
    ]) {
      expect(setFieldValue("{{$n = 1}}", "n", given!)).toBe(`{{$n = ${written}}}`)
    }
  })
})

describe("bakeFields", () => {
  const text = svg(
    '{{$sky "Céu" = #67dcee}}{{$gap "Gap" = 10}}{{$title "Título" = Hello}}{{$pick "Show" = @followers}}' +
      '<rect fill="{{$sky}}" x="{{$gap}}"/><text>{{$title}} {{$pick}} {{$gap * 100}}</text>'
  )
  const values = { followers: 1234, stars: 5678 }

  it.each<FieldValues>([
    {},
    { sky: "#000000", gap: 20, title: "Olá, mundo", pick: "@stars" },
    { sky: "#abc", gap: "1e3", title: "  spaced out  " },
    { sky: "red", gap: "wide", title: 1234567, pick: "stars", other: "x" },
    { sky: "", gap: "", title: "", pick: "" },
    { title: "2024" },
    { title: "#fff" },
    { title: "@followers" },
    { title: "a {brace} }} and a\nline\r\nbreak" },
    { title: `"quoted" & <tagged> $gap =` },
    { title: "x".repeat(199) + " yz" },
    { gap: -0.000001 },
  ])("draws the same as the settings given apart (%j)", (fields) => {
    const baked = bakeFields(text, fields)
    expect(draw(baked, { values }).svg).toBe(draw(text, { values, fields }).svg)
  })

  it("leaves the text alone where the value does not fit", () => {
    expect(bakeFields(text, { sky: "red", gap: "wide", pick: "stars", nothing: "x" })).toBe(text)
  })

  it("keeps labels and types", () => {
    const baked = bakeFields(text, { sky: "#000", gap: 2, title: "99", pick: "@stars" })
    expect(drawingFields(baked).map(({ label, type, value }) => [label, type, value])).toEqual([
      ["Céu", "color", "#000"],
      ["Gap", "number", "2"],
      ["Título", "text", "99"],
      ["Show", "data", "@stars"],
    ])
  })

  it("writes a color in place of a variable, and leaves an uploaded picture apart", () => {
    const site = svg(
      '{{$color "Cor" = @color}}{{$photo "Foto" = @image}}<image href="{{$photo}}"/><path fill="{{$color}}"/>'
    )
    const picture =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    const given = { color: "#ff0000", photo: picture, other: picture }
    const baked = bakeFields(site, given)
    expect(baked).toBe(site.replace("@color", "#ff0000"))
    expect(pictureFields(site, given)).toEqual({ photo: picture })
    const drawn = draw(baked, { values: { color: "#00ff00" }, fields: pictureFields(site, given) }).svg
    expect(drawn).toBe(draw(site, { values: { color: "#00ff00" }, fields: given }).svg)
    expect(drawn).toContain(picture)
    // A text setting that starts with "data:" is a text
    expect(pictureFields(svg("{{$a = x}}"), { a: picture })).toEqual({})
  })

  it("writes into the first of two declarations", () => {
    expect(bakeFields("{{$a = 1}}{{$a = 2}}", { a: 3 })).toBe("{{$a = 3}}{{$a = 2}}")
  })
})

describe("findDrawing", () => {
  const drawing = '<svg viewBox="0 0 415 100">\n  <text>{{followers}}</text>\n</svg>'

  it("takes the drawing out of words and fences", () => {
    expect(findDrawing(drawing)).toBe(drawing)
    expect(findDrawing(`Sure! Here it is:\n\n\`\`\`svg\n${drawing}\n\`\`\`\n\nEnjoy.`)).toBe(drawing)
    expect(findDrawing(`Here you go: ${drawing} Hope it helps.`)).toBe(drawing)
  })

  it("is not fooled by a <svg> in the words", () => {
    expect(findDrawing(`This <svg> element shows your followers:\n\n${drawing}`)).toBe(drawing)
  })

  it("keeps what declares it", () => {
    const declared = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE svg>\n${drawing}`
    expect(findDrawing(`Code:\n${declared}\nDone`)).toBe(declared)
  })

  it("takes the whole drawing of two code blocks", () => {
    const small = '<svg viewBox="0 0 1 1"/></svg>'
    const answer = `First the idea:\n\`\`\`svg\n${small}\n\`\`\`\nand in full:\n\`\`\`xml\n${drawing}\n\`\`\`\nbye </svg>`
    expect(findDrawing(answer)).toBe(drawing)
    expect(findDrawing(`\`\`\`css\nsvg { }\n\`\`\`\n\`\`\`\n${drawing}\n\`\`\``)).toBe(drawing)
  })

  it("goes from the first root to the last close when the text is between them", () => {
    const nested = '<svg viewBox="0 0 2 2"><svg x="1"></svg>\nhalf way\n</svg>'
    expect(findDrawing(`answer:\n${nested}\nend`)).toBe(nested)
  })

  it.each([
    "",
    "no drawing here",
    '<svg viewBox="0 0 1 1"><g>',
    "only the end </svg>",
    "</svg> then <svg >",
    "<svgx></svg>",
  ])("is null for %j", (answer) => {
    expect(findDrawing(answer)).toBeNull()
  })

  it("is null when the answer was cut before </svg>", () => {
    expect(findDrawing('```svg\n<svg viewBox="0 0 415 100">\n<text>hi</text>\n```')).toBeNull()
  })
})

describe("drawingTags", () => {
  it("tells values, blocks and settings apart", () => {
    const tags = [
      ["{{followers}}", "value"],
      ["{{stars|star|stars}}", "value"],
      ['{{$sky "Sky" = #fff}}', "field"],
      ["{{$sky}}", "field"],
      ["{{fit(20, 240, $title)}}", "field"],
      ["{{#languages $many}}", "block"],
      ["{{ i * 2 }}", "value"],
      ["{{price|$ each|$ all}}", "value"],
      ["{{/languages}}", "block"],
    ] as const
    const text = tags.map(([tag]) => tag).join(" x ")
    expect(drawingTags(text).map(({ start, end, kind }) => [text.slice(start, end), kind])).toEqual(tags)
  })
})
