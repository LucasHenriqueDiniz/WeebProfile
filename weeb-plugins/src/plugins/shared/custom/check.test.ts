import { describe, expect, it } from "vitest"
import { checkDrawing } from "./check"
import { DrawingError } from "./drawing-error"
import { draw, wrap } from "./test-helpers"

const values = {
  name: "Zé",
  followers: 3,
  title: "Site",
  list: [{ name: "a", percent: 50 }],
  g: "#g",
  avatar: "data:image/png;base64,AAAA",
}

const HARMLESS = [
  '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n<!-- a -- b -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 5" data-x="{{$p = 2}}" aria-label="{{name}}">\n  <title>{{$t "Title" = x}}</title><desc>http://example.com</desc>\n</svg>\n<!-- end -->\n',
  '<svg viewBox="0 0 {{width(title, 13) + 44}} 42"><rect width="{{width(title, 13) + 44}}"/><image href="{{avatar}}"/></svg>',
  wrap(
    "<style>\n  /* c */ text { font-family: Poppins, sans-serif }\n  @keyframes k { to { transform: translateX(-7px) } }\n  .a{{n}} { fill: {{$c = #fff}}; width: calc({{followers}}px) }\n</style>"
  ),
  wrap(
    '<defs><linearGradient id="g"/></defs><rect fill="url(#g)" style="fill:url({{g}})"/><rect fill="{{g}}"/><use href="#g"/><use href="#{{name}}"/>'
  ),
  wrap('<a href="{{name}}"><switch><image href="data:image/png;base64,AAAA"/></switch></a>'),
  wrap('{{#list 3}}<text y="{{i * 3}}" style="animation-delay:-{{i}}s">{{name|16}} {{percent}}%</text>{{/list}}'),
  wrap('<rect {{#repeat 2}}x="1"{{/repeat}}/><g sodipodi:role="line" inkscape:label="a" xmlns:inkscape="x"/>'),
  wrap(
    '<g id="ink"/><rect fill="url(#{{\nink\r\n}})" style="fill:{{\n$c\n"Cor" = #fff\n}}"/><use href="#{{\nink\n}}"/>'
  ),
]

describe("checkDrawing", () => {
  it.each(HARMLESS)("returns a harmless drawing unchanged: %s", (text) => {
    const checked = checkDrawing(text)
    expect(checked.text).toBe(text)
    expect(checked.removed).toEqual([])
  })

  it("lists the fields", () => {
    expect(
      checkDrawing(wrap('<text>{{$a_b = #fff}}{{$n "N°" = 1.5}}{{$d = @name}}{{$t “Curly” = a b}}{{$a_b = 2}}</text>'))
        .fields
    ).toEqual([
      { name: "a_b", label: "a b", type: "color", value: "#fff" },
      { name: "n", label: "N°", type: "number", value: "1.5" },
      { name: "d", label: "d", type: "data", value: "@name" },
      { name: "t", label: "Curly", type: "text", value: "a b" },
    ])
  })

  it("cuts only what would run or load", () => {
    const text = wrap(
      '\n  <!-- keep -->\n  <script>x()</script>\n  <rect  onload="x()" fill="red" />\n  <style>\n    @import "a.css";\n    a { fill: url(https://x.example); stroke: red }\n  </style>\n  <image href="https://x.example/a.png"/>\n'
    )
    const checked = checkDrawing(text)
    expect(checked.text).toBe(
      wrap(
        '\n  <!-- keep -->\n  \n  <rect fill="red" />\n  <style>\n    \n    a { ; stroke: red }\n  </style>\n  <image/>\n'
      )
    )
    expect(checked.removed).toEqual([
      { kind: "element", name: "script" },
      { kind: "attribute", name: "onload" },
      { kind: "css", name: "@import" },
      { kind: "link", name: "https://x.example" },
      { kind: "link", name: "https://x.example/a.png" },
    ])
    expect(checkDrawing(checked.text).text).toBe(checked.text)
    expect(draw(checked.text).svg).toBe(draw(text).svg)
  })

  it.each([
    '<metadata>{{$c "Colour" = #fff}}</metadata><rect fill="{{$c}}"/>',
    '<script>{{$c "Colour" = #fff}}</script><rect fill="{{$c}}"/>',
    '<rect onload="{{$c = #fff}}" fill="{{$c}}"/>',
    `<rect onload='{{$c "Colour" = #fff}}' fill="{{$c}}"/>`,
    `<rect style='fill:url(https://{{$c "Colour" = #fff}});stroke:{{$c}}'/>`,
    '<style>@import "{{$c = #fff}}"; rect { fill: {{$c}} }</style>',
    "<style><![CDATA[@font-face { x: {{$c = #fff}} } rect { fill: {{$c}} }]]></style>",
    "<style>rect { fill: url(https://{{$c = #fff}}); stroke: {{$c}} }</style>",
    '<rect style="fill:url(https://{{$c = #fff}});stroke:{{$c}}"/>',
    "<g>{{#list}}<script>{{name}}</script><rect/>{{/list}}</g>",
    "{{#list}}<script>{{/list}}</script><rect/>",
  ])("keeps blocks and fields of what it cuts: %s", (body) => {
    const text = wrap(body)
    const checked = checkDrawing(text)
    expect(draw(checked.text, { values }).svg).toBe(draw(text, { values }).svg)
    expect(checkDrawing(checked.text).text).toBe(checked.text)
  })

  it.each([
    `<rect fill="{{$c}}var('~{{$c}}"/>`,
    '<rect fill="{{i}}var(("/>',
    '<rect fill="url({{$c = #fff}}{spin"/>',
    '<rect fill="u\\72l({{$c = #fff}}from"/>',
    '<rect style="fill:{{fn}}(1px)"/>',
    '<rect fill="{{$c}}url(#d!important~"/>',
    '<rect fill="url({{$c}}#dspin*/"/>',
    '<rect fill="url(#{{name}})" style="filter:url({{g}})"/>',
  ])("draws the same before and after, variables inside CSS included: %s", (body) => {
    const text = wrap(body)
    expect(draw(checkDrawing(text).text, { values }).svg).toBe(draw(text, { values }).svg)
  })

  it.each([
    '<rect fill="url({{x}}https://a.example)"/>',
    '<rect fill="url({{x}}//a.example)"/>',
    '<rect fill="{{x}}url(https://a.example)"/>',
    "<style>a{fill:{{x}}url(https://a.example)}</style>",
    '<style>a{fill:u{{x}}rl("https://a.example")}</style>',
  ])("still cuts an address next to a variable: %s", (body) => {
    expect(checkDrawing(wrap(body)).text).not.toContain("a.example")
  })

  it("drops a second href that would take the place of a cut one", () => {
    const text = wrap('<use href="https://x.example#a" xlink:href="#a"/>')
    expect(checkDrawing(text).text).toBe(wrap("<use/>"))
  })

  it("removes the mask character before anything else", () => {
    expect(checkDrawing(wrap("<text>a\ue000b</text>")).text).toBe(wrap("<text>ab</text>"))
  })

  it("checks the template and the size", () => {
    const code = (text: string) => {
      try {
        checkDrawing(text)
        return "passed"
      } catch (error) {
        return error instanceof DrawingError ? error.code : "thrown"
      }
    }
    expect(code(wrap("{{#a}}"))).toBe("unclosed_block")
    expect(code(wrap("{{1 +}}"))).toBe("bad_expression")
    expect(code("<svg></svg>")).toBe("no_viewbox")
    expect(code('<svg viewBox="0 0 1 9"/>')).toBe("too_tall")
    expect(code(wrap(Array.from({ length: 41 }, (_, i) => `<g id="{{$f${i} = 1}}"/>`).join("")))).toBe(
      "too_many_fields"
    )
    expect(code(wrap(" ".repeat(250_000)))).toBe("too_long")
    expect(code(wrap("{{#repeat 60}}{{#repeat 40}}{{/}}{{/}}"))).toBe("too_many_repeats")
    expect(code(wrap("{{$n = 3000}}{{#repeat $n}}{{/}}"))).toBe("too_many_repeats")
    expect(code(wrap("{{$n = 30}}{{#repeat $n * 100}}{{/}}"))).toBe("too_many_repeats")
    expect(code(wrap("{{#repeat -1}}{{/}}"))).toBe("bad_limit")
    expect(code(wrap("{{$n = 3}}{{#a 2 - $n}}{{/}}"))).toBe("bad_limit")
  })

  it("counts the repeats with the settings it will be drawn with", () => {
    const text = wrap('{{$copies = 1}}{{#repeat $copies}}<circle r="1"/>{{/repeat}}')
    expect(checkDrawing(text).text).toBe(text)
    expect(checkDrawing(text, { copies: 2_000 }).text).toBe(text)
    const code = (copies: number | string) => {
      try {
        checkDrawing(text, { copies })
        return "passed"
      } catch (error) {
        return error instanceof DrawingError ? error.code : "thrown"
      }
    }
    expect([2_001, "2001", -1].map(code)).toEqual(["too_many_repeats", "too_many_repeats", "bad_limit"])
  })

  it.each([
    // What a list has, not what is asked of it
    ["{{#languages $many}}<g/>{{/}}", 2_500, true],
    ["{{#languages $many}}{{#repeat 40}}<g/>{{/}}{{/}}", 60, true],
    ["{{#months $many}}{{#repeat 40}}<g/>{{/}}{{/}}", 60, true],
    // Everybody has a whole year of days
    ["{{#days $many}}{{#repeat 20}}<g/>{{/}}{{/}}", 5, true],
    ["{{#days $many}}{{#repeat 20}}<g/>{{/}}{{/}}", 100, false],
    ["{{#days}}{{#repeat $many}}<g/>{{/}}{{/}}", 4, true],
    ["{{#days}}{{#repeat $many}}<g/>{{/}}{{/}}", 5, false],
  ])("counts the items of a list as the drawing will find them: %s with %d", (body, many, fits) => {
    const text = wrap(`{{$many = 1}}${body}`)
    const check = () => checkDrawing(text, { many }).text
    if (fits) expect(check()).toBe(text)
    else expect(check).toThrow("repeats too many times")
  })

  it("does not refuse what draws with the lists people have", () => {
    const windows = wrap('{{#languages}}{{#repeat 40}}<rect y="{{i}}"/>{{/}}{{/}}')
    expect(checkDrawing(windows).text).toBe(windows)
    const languages = Array.from({ length: 22 }, (_, i) => ({ name: `l${i}` }))
    expect(draw(windows, { values: { languages } }).missing).toEqual([])
  })

  it("says the line of the text it was given, after a prolog of several lines too", () => {
    const line = (text: string) => {
      try {
        checkDrawing(text)
      } catch (error) {
        if (error instanceof DrawingError) return `${error.code} ${error.line}`
      }
      return "passed"
    }
    const prolog = '<!DOCTYPE svg PUBLIC "a"\n "b" [\n<!ENTITY x "y">\n]>\n<?editor\n a="b"?>\n'
    expect(line(`${prolog}<svg/>`)).toBe("no_viewbox 7")
    expect(line(`${prolog}<svg viewBox="0 0 1 9"/>`)).toBe("too_tall 7")
    expect(line(wrap(Array.from({ length: 41 }, (_, i) => `\n{{$f${i} = 1}}`).join("")))).toBe("too_many_fields 42")
  })
})
