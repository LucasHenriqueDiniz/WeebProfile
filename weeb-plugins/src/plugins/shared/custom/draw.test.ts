import { describe, expect, it } from "vitest"
import { textWidth } from "../../../utils/text-lines"
import { DrawingError } from "./drawing-error"
import { draw, inside, wrap } from "./test-helpers"

const values = {
  followers: 1234,
  name: "Zé & <b>",
  p: 54.612,
  year: "2007",
  avatar: "data:image/png;base64,AAAA",
  langs: [
    { name: "TS", color: "#3178c6", pct: 50 },
    { name: "Lua", color: "#000080", pct: 25 },
  ],
}

const show = (body: string, fields?: Record<string, string | number>) => inside(body, { values, fields })
const missingIn = (body: string) => draw(wrap(body), { values }).missing

function errorOf(text: string, input: Parameters<typeof draw>[1] = {}): DrawingError {
  try {
    draw(text, input)
  } catch (error) {
    if (error instanceof DrawingError) return error
    throw error
  }
  throw new Error("nothing was thrown")
}

describe("values", () => {
  it("adds separators to numbers in text, not in attributes or styles", () => {
    expect(show("<text>{{followers}}</text>")).toBe("<text>1,234</text>")
    expect(show('<rect width="{{followers}}"/>')).toBe('<rect width="1234"/>')
    expect(show('<rect style="width:{{followers}}px"/>')).toBe('<rect style="width:1234px"/>')
    expect(show("<style>rect{width:{{followers}}px}</style>")).toContain("width:1234px")
  })

  it("leaves strings as they are", () => {
    expect(show("<text>{{year}}</text>")).toBe("<text>2007</text>")
  })

  it("writes data as characters, never as markup or template", () => {
    expect(show("<text>{{name}}</text>")).toBe("<text>Zé &amp; &lt;b&gt;</text>")
    const svg = inside('<text fill="{{c}}">{{t}}</text><text><![CDATA[{{t}}]]></text>', {
      values: { c: '" onload="alert(1)', t: "]]></text><script>{{followers}}</script>" },
    })
    expect(svg).not.toContain("<script")
    expect(svg).not.toContain('onload="')
    expect(svg).toContain("{{followers}}")
    expect(svg.match(/\]\]&gt;&lt;\/text&gt;&lt;script&gt;/g)).toHaveLength(2)
  })

  it("keeps a value inside CSS as one value", () => {
    const body = '<style>rect{fill:{{c}}}</style><rect style="fill:{{c}}"/>'
    expect(inside(body, { values: { c: "red;}{\"'<>@\\" } })).toBe(
      '<style>rect:where(.c_x,.c_x *){fill:red}</style><rect style="fill:red"/>'
    )
    const svg = inside(body, { values: { c: 'red;}*{fill:blue} @import "x" //**/x' } })
    expect(svg).toBe("<style/><rect/>")
  })

  it("handles lists, indexes, maths and cuts", () => {
    expect(show('{{#langs}}<rect x="{{i * 10 + 2}}" fill="{{color}}"/>{{/langs}}')).toBe(
      '<rect x="2" fill="#3178c6"/><rect x="12" fill="#000080"/>'
    )
    expect(show("<text>{{langs.2.name}}</text>")).toBe("<text>Lua</text>")
    expect(show("<text>{{#langs 1}}{{n}}/{{total}}{{/}}</text>")).toBe("<text>1/1</text>")
    expect(show('<g x="{{(p - 4.612) / 2}}"/>')).toBe('<g x="25"/>')
    expect(show("<text>{{langs.2.name|2}}</text>")).toBe("<text>L…</text>")
    expect(show("<text>{{name|4}}</text>")).toBe("<text>Zé…</text>")
    expect(show("<text>{{followers + 1|3}}</text>")).toBe("<text>1,…</text>")
  })

  it("writes one word for one and another for many", () => {
    const stars = (count: unknown) =>
      inside("<text>{{stars}} {{stars|star | stars}}</text>", { values: { stars: count as number } })
    expect(stars(1)).toBe("<text>1 star</text>")
    expect(stars(2)).toBe("<text>2 stars</text>")
    expect(stars(0)).toBe("<text>0 stars</text>")
    expect(stars(undefined)).toBe("")
    expect(show("<text>{{year}}: {{gone|star|stars}}</text>")).toBe("<text>2007: </text>")
    expect(show("<text>{{followers - 1233|<b>|b}}{{followers|a|}}</text>")).toBe("<text>&lt;b&gt;</text>")
  })

  it("repeats without a list, and inner names win", () => {
    expect(show('{{#repeat 3}}<circle cx="{{i * 7 % 10}}"/>{{/repeat}}')).toBe(
      '<circle cx="0"/><circle cx="7"/><circle cx="4"/>'
    )
    expect(
      inside("<text>{{#a}}{{n}}:{{name}}:{{total}} {{/a}}</text>", { values: { name: "out", a: [{ total: 9 }] } })
    ).toBe("<text>1:out:9 </text>")
    expect(inside("<text>{{#a}}{{value}};{{/a}}</text>", { values: { a: ["x", "y"] as never } })).toBe(
      "<text>x;y;</text>"
    )
  })

  it("has the maths functions and divides by zero as 0", () => {
    expect(show('<g x="{{sqrt(followers + 62) * 2}}" y="{{max(2, min(9, p)) - round(1.4)}}"/>')).toBe(
      '<g x="72" y="8"/>'
    )
    expect(show('<g x="{{1 / 0 + 5 % 0 + floor(1.9) + ceil(.5) + abs(-3)}}"/>')).toBe('<g x="5"/>')
    expect(show('<g x="{{sqrt(-1)}}"/>')).toBe('<g x=""/>')
    const width = Number(/x="([\d.]+)"/.exec(show('<g x="{{width(langs.1.name, 10) + 1}}"/>'))![1])
    expect(width).toBeCloseTo(12.86, 2)
    // As it is written: "1,234"
    expect(show('<g x="{{width(followers, 10)}}"/>')).toBe('<g x="24.5"/>')
  })

  it("gives the size at which a text fits, never more than the one asked for", () => {
    const size = (source: string, fields?: Record<string, string>) =>
      Number(/x="([\d.]*)"/.exec(inside(`<g x="{{${source}}}"/>{{$title = Mine}}`, { values, fields }))![1])
    expect(size("fit(20, 200, $title)")).toBe(20)
    const long = "A title that nobody would call short"
    const small = size("fit(20, 200, $title)", { title: long })
    expect(small).toBeLessThan(20)
    expect(textWidth(long, small, "poppins", 600)).toBeCloseTo(196, 0)
    // Several texts are one line, with a space between
    expect(size("fit(20, 60, followers, year)")).toBe(size("fit(20, 60, $title)", { title: "1,234 2007" }))
    expect(size("fit(20, 200, nothing)")).toBe(20)
  })

  it("reads own properties only", () => {
    const body = "<text>{{constructor}}{{toString}}{{name.length}}{{langs.map}}{{__proto__.x}}{{langs.0.name}}</text>"
    expect(show(body)).toBe("")
    expect(missingIn(body)).toEqual([
      "constructor",
      "toString",
      "name.length",
      "langs.map",
      "__proto__.x",
      "langs.0.name",
    ])
  })

  it("reports what is missing and counts it as 0 in maths", () => {
    const body = '<text>{{nothing}}{{langs.9.name}}{{langs}}</text><g x="{{nothing + 2}}"/>{{#none}}<rect/>{{/none}}'
    expect(show(body)).toBe('<g x="2"/>')
    expect(missingIn(body)).toEqual(["nothing", "langs.9.name", "langs", "none"])
  })

  it("leaves braces that make no tag", () => {
    expect(show("<text>{ {{ a {x}</text>")).toBe("<text>{ {{ a {x}</text>")
  })
})

/** "h total" with no hours before it says nothing. */
describe("a text about data the account does not have", () => {
  const account = { none: null, blank: "", zero: 0, name: "Zé", list: [{ a: 1 }, { a: null }], empty: [] }
  const drawn = (body: string, fields?: Record<string, string | number>) => inside(body, { values: account, fields })

  it.each([
    "<text>{{none}} h total</text>",
    "<text>★ {{blank|9}}</text>",
    "<text>{{none}} {{none|game|games}}, {{gone}} left</text>",
    "<text>{{none * 2 + 1}} points</text>",
    "<text>{{$n = @none}} {{$label = contributions}}</text>",
    "<text>Knows {{#gone 3}}{{a}}{{/gone}}</text>",
    "<text><tspan>{{none}} h</tspan> in all</text>",
    '<text x="{{zero}}">{{none}} h</text>',
  ])("is not drawn: %s", (body) => {
    expect(drawn(`<g>${body}</g>`)).toBe("<g/>")
  })

  it.each([
    ["<text>{{zero}} h total</text>", "<text>0 h total</text>"],
    ["<text>{{none}} by {{name}}</text>", "<text> by Zé</text>"],
    ["<text>Hello</text>", "<text>Hello</text>"],
    ["<text>{{$title = Mine}}</text>", "<text>Mine</text>"],
    ["<text>Knows {{#empty}}{{a}}{{/empty}}</text>", "<text>Knows </text>"],
    ["<text>{{name}}<tspan> · {{none}} h</tspan></text>", "<text>Zé</text>"],
    ["{{none}}<text>a</text>{{none}}<text>b</text>{{none}}", "<text>a</text><text>b</text>"],
    ["{{#list}}<text>{{n}}: {{a}}</text>{{/list}}", "<text>1: 1</text>"],
  ])("is drawn when some of it is there, or it is about none: %s", (body, expected) => {
    expect(drawn(body)).toBe(expected)
  })

  it("goes with its name still in the list of what is missing", () => {
    expect(draw(wrap("<text>{{none}} h</text>"), { values: account }).missing).toEqual(["none"])
  })
})

describe("fields", () => {
  const drawing = wrap(
    '<g fill="{{$water "Cor da água" = #67dcee}}"><text>{{$title = Oi, mundo}} {{$n = @followers}}</text>' +
      '{{#langs $many}}<rect x="{{i * $step}}" fill="{{$water}}"/>{{/langs}}<g x="{{$many = 1}}" y="{{$step = 7}}"/></g>'
  )
  const filled = (fields?: Record<string, string | number>) => draw(drawing, { values, fields }).svg

  it("writes the declared values", () => {
    expect(filled()).toContain(
      '<g fill="#67dcee"><text>Oi, mundo 1,234</text><rect x="0" fill="#67dcee"/><g x="1" y="7"/>'
    )
  })

  it("takes the person's values when they fit", () => {
    const svg = filled({ water: "#ff0000", title: "<script>", n: "@name", many: 2, step: "9" })
    expect(svg).toContain(
      'fill="#ff0000"><text>&lt;script&gt; Zé &amp; &lt;b&gt;</text><rect x="0" fill="#ff0000"/><rect x="9" fill="#ff0000"/>'
    )
  })

  it("falls back to the declared value when they do not", () => {
    const svg = filled({ water: "red;}</style>", many: "x", n: "@nothing", step: Infinity })
    expect(svg).toContain('<g fill="#67dcee">')
    expect(svg).toContain("Oi, mundo 1,234")
    expect(svg).toContain('<g x="1" y="7"/>')
    expect(filled({ n: "@langs" })).toContain("Oi, mundo 1,234")
  })

  it("reports a data field whose variable is missing", () => {
    expect(draw(wrap("<text>{{$n = @nothing}}{{$undeclared}}</text>")).missing).toEqual(["$n", "$undeclared"])
  })

  it("cuts a text field at 200 characters", () => {
    expect(show("<text>{{$t = a}}</text>", { t: "x".repeat(500) })).toBe(`<text>${"x".repeat(200)}</text>`)
  })
})

describe("the root", () => {
  it("takes its height from the viewBox and pins the drawing in its box", () => {
    const result = draw('<svg viewBox="0 0 415 262" width="10" x="3" overflow="visible" id="a" class="b"></svg>')
    expect(result).toMatchObject({ width: 415, height: 262, missing: [], removed: [] })
    expect(result.svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" class="c_x c_x__b" width="415" height="262" viewBox="0 0 415 262"' +
        ' preserveAspectRatio="none" id="c_x__a" style="transform:none!important;translate:none!important;' +
        "rotate:none!important;scale:none!important;offset:none!important;width:415px!important;" +
        'height:262px!important;overflow:hidden!important">' +
        "<style>@media (prefers-reduced-motion:reduce){.c_x,.c_x *{animation:none!important}}</style></svg>"
    )
  })

  it("keeps the clip its author gave it", () => {
    const text =
      '<svg viewBox="0 0 10 5" style="clip-path:url(#crop)"><clipPath id="crop"><circle r="2"/></clipPath></svg>'
    expect(draw(text).svg.match(/clip-path:[^;"]*/g)).toEqual(["clip-path:url(#c_x__crop)"])
  })

  it.each(["c-x", "x", "c_", "c_x_", "c_x__y", "c_X", 'c_x"'])(
    "takes no scope that two drawings could share: %s",
    (scope) => {
      expect(() => draw(wrap(""), { scope })).toThrow("scope")
    }
  )

  it("does not let an animation move the root", () => {
    expect(
      inside(
        '<animateMotion path="M0 0L99 0" dur="1s"/><animateTransform attributeName="transform" type="scale" to="9"/>'
      )
    ).toBe("")
    expect(show('<g><animateMotion path="M0 0" dur="1s"/></g>')).toBe('<g><animateMotion path="M0 0" dur="1s"/></g>')
  })

  it.each([
    ["an address that is not kept", '<animateMotion href="javascript:x" path="M0 0L99 0" dur="1s"/>'],
    ["an address with a space", '<animateMotion href="# a" path="M0 0L99 0" dur="1s"/>'],
    ["a second address", '<g><animateMotion xlink:href="#root" href="#other" path="M0 0L99 0" dur="1s"/></g>'],
  ])("does not let an animation move the root from behind %s", (_name, body) => {
    expect(draw(`<svg id="root" viewBox="0 0 10 5">${body}</svg>`).svg).not.toContain("animateMotion")
  })

  it("is never so flat that it has no height", () => {
    expect(draw('<svg viewBox="0 0 10000 1"/>').height).toBe(1)
  })

  it("makes a viewBox from numeric width and height", () => {
    expect(draw('<svg width="20px" height="10"/>').svg).toContain('viewBox="0 0 20 10"')
  })

  it("reads a drawing program's prolog", () => {
    const text =
      '\ufeff<?xml version="1.0"?>\n<!-- made -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x" [\n<!ENTITY a "]>">\n]>\n<svg width="20" height="10"><g/></svg>trailing <junk'
    expect(draw(text).height).toBe(208)
  })

  it.each([
    ["not_svg", "hi"],
    ["not_svg", "<html></html>"],
    ["not_svg", '<svg:svg viewBox="0 0 1 1"/>'],
    ["no_viewbox", "<svg></svg>"],
    ["no_viewbox", '<svg width="100%" height="10"/>'],
    ["no_viewbox", '<svg viewBox="0 0 0 1"/>'],
    ["no_viewbox", '<svg viewBox="0 0 1e308 1e308"/>'],
    ["no_viewbox", '<svg viewBox="-2000000 0 10 10"/>'],
    ["no_viewbox", '<svg width="1000001" height="10"/>'],
    ["too_tall", '<svg viewBox="0 0 10 51"/>'],
    ["bad_tag", wrap("<rect width=3/>")],
    ["bad_tag", wrap("<rect hidden/>")],
    ["bad_tag", wrap("a < b")],
    ["unclosed_tag", wrap("<g>")],
    ["unopened_tag", wrap("</g>")],
    ["unclosed_block", wrap("{{#a}}")],
    ["unopened_block", wrap("{{/a}}")],
    ["unopened_block", wrap("{{#a}}{{/b}}")],
    ["bad_expression", wrap("{{1 +}}")],
    ["bad_expression", wrap("{{sqrt(4}}")],
    ["bad_expression", wrap("{{a|b}}")],
    ["bad_expression", wrap("{{a|b|c|d}}")],
    ["bad_limit", wrap("{{#repeat}}{{/}}")],
    ["bad_limit", wrap("{{#repeat -1}}{{/}}")],
    ["bad_limit", wrap("<text>{{$a = x}}</text>{{#repeat $a}}{{/}}")],
  ])("refuses with %s: %s", (code, text) => {
    expect(errorOf(text).code).toBe(code)
  })
})

describe("errors", () => {
  it("say the line of the author's text", () => {
    expect(errorOf('<svg viewBox="0 0 1 1">\n<g>\n<rect/>\n</svg>').message).toBe(
      "Custom drawing, line 2: <g> is never closed"
    )
    expect(errorOf("a\n{{#langs}}").message).toBe("Custom drawing, line 2: {{#langs}} is never closed")
    expect(errorOf("a\n{{#langs}}")).toMatchObject({ line: 2, reason: "{{#langs}} is never closed" })
  })

  it("say the line also after a block of several lines was filled", () => {
    const text = '<svg viewBox="0 0 1 1">\n{{#repeat 3}}\n<rect/>\n\n{{/repeat}}\n<rect width=3/>\n</svg>'
    expect(errorOf(text).line).toBe(6)
  })

  it("say the line also after a value of several lines", () => {
    const text = '<svg viewBox="0 0 1 1">\n<text>{{x}}</text>\n<g>\n</svg>'
    expect(errorOf(text, { values: { x: "a\nb\nc\nd" } })).toMatchObject({ code: "unclosed_tag", line: 3 })
  })

  it("say the line of the first field too many", () => {
    const text = wrap(Array.from({ length: 42 }, (_, i) => `\n<g opacity="{{$f${i} = 1}}"/>`).join(""))
    expect(errorOf(text)).toMatchObject({ code: "too_many_fields", line: 42 })
  })
})

describe("references", () => {
  it("prefixes ids, classes, local links and animation times", () => {
    expect(
      show(
        '<g id="a b" class="x y"/><use xlink:href="#a" href="#z"/><rect fill="url(#g) red" clip-path="url(\'#g\')"/>' +
          '<set attributeName="x" begin="fish.end+0.5s;2s; b.begin" to="1"/>'
      )
    ).toBe(
      '<g id="c_x__a_b" class="c_x__x c_x__y"/><use href="#c_x__a"/><rect fill="url(#c_x__g) red" clip-path="url(#c_x__g)"/>' +
        '<set attributeName="x" begin="c_x__fish.end+0.5s;2s;c_x__b.begin" to="1"/>'
    )
  })

  it.each([
    ["button.click", "c_x__button.click"],
    ["a.b.mouseover+0.5s; click", "c_x__a.b.mouseover+0.5s;click"],
    ["a.repeat(2) - 1s;a.end", "c_x__a.repeat(2) - 1s;c_x__a.end"],
    ["2.5s;-1.5s;+.5s;1:02.5;indefinite", "2.5s;-1.5s;+.5s;1:02.5;indefinite"],
    ["accessKey(a);wallclock(2026-01-01T00:00:00.5Z)", "accessKey(a);wallclock(2026-01-01T00:00:00.5Z)"],
  ])("follows what an animation starts with: %s", (begin, out) => {
    expect(show(`<set attributeName="x" begin="${begin}" to="1"/>`)).toBe(
      `<set attributeName="x" begin="${out}" to="1"/>`
    )
  })

  it("writes ids an animation can wait for: a browser reads a dash in one as a minus", () => {
    expect(show('<g id="a"/>')).toMatch(/^<g id="[a-z_]+"\/>$/)
  })

  it("keeps raster images, and https ones only when they are values and asked for", () => {
    expect(show('<image href="{{avatar}}"/><image href="data:image/jpg;base64,AA AA"/>')).toBe(
      '<image href="data:image/png;base64,AAAA"/><image href="data:image/jpeg;base64,AAAA"/>'
    )
    const remote = { values: { cover: "https://a.example/x.png" }, remoteImages: true }
    expect(inside('<image href="{{cover}}"/><image href="https://b.example/y.png"/>', remote)).toBe(
      '<image href="https://a.example/x.png"/><image/>'
    )
    expect(inside('<image href="{{cover}}"/>', { values: remote.values })).toBe("<image/>")
    expect(inside('<use href="{{cover}}"/>', remote)).toBe("<use/>")
  })

  it("opens links, drops notes and editor data, and reports the rest", () => {
    const result = draw(
      wrap(
        '<a href="#x"><rect/></a><title>t</title><desc>d</desc><metadata><x/></metadata><sodipodi:namedview/>' +
          '<foreignObject><p/></foreignObject><rect onload="x" data-a="1" cursor="url(#a)" id="r"/>'
      )
    )
    expect(result.svg).toContain('<rect/><rect id="c_x__r"/><style>')
    expect(result.removed).toEqual([
      { kind: "element", name: "foreignObject" },
      { kind: "attribute", name: "onload" },
    ])
  })

  it("keeps only animations of what draws", () => {
    expect(show('<g><animate attributeName="href" to="#a"/><set attributeName="class" to="x"/></g>')).toBe("<g/>")
    expect(show('<g><animate attributeName="fill" values="#fff; url(#g);"/></g>')).toBe(
      '<g><animate attributeName="fill" values="#fff;url(#c_x__g);"/></g>'
    )
    expect(show('<feTurbulence numOctaves="99"/>')).toBe('<feTurbulence numOctaves="8"/>')
  })

  it("decodes before checking and encodes what goes out", () => {
    expect(show('<text class="a&#32;b">a & b &amp; c &nbsp;&hellip;&foo;&#0;&#x41;\u0002</text>')).toBe(
      '<text class="c_x__a c_x__b">a &amp; b &amp; c \u00a0…&amp;foo;A</text>'
    )
  })
})
