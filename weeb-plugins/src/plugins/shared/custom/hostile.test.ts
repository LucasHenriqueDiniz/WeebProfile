import { describe, expect, it } from "vitest"
import { checkDrawing, drawCustom } from "./index"

const wrap = (body: string) => `<svg viewBox="0 0 10 5">${body}</svg>`
const draw = (text: string, values: Record<string, string> = {}) =>
  drawCustom({ text, values, scope: "c-x", width: 415 }).svg

/** What no output may hold, whatever went in. The xmlns is the only address allowed. */
function expectHarmless(svg: string) {
  const rest = svg
    .replaceAll('xmlns="http://www.w3.org/2000/svg"', "")
    .replaceAll('xmlns:x="http://www.w3.org/1999/xlink"', "")
    .toLowerCase()
  expect(rest).not.toContain("script")
  expect(rest).not.toMatch(/\son[a-z]+\s*=/)
  expect(rest).not.toContain("http")
  expect(rest).not.toContain("javascript")
  expect(rest).not.toContain("@import")
  expect(rest).not.toContain("foreignobject")
  expect(rest).not.toContain("iframe")
  expect(rest).not.toContain("evil")
}

const evil = "https://evil.example/x"

const BODIES: Record<string, string> = {
  script: "<script>alert(1)</script><rect/>",
  "script in CDATA": "<script><![CDATA[alert(1)]]></script>",
  "prefixed script": "<svg:script>alert(1)</svg:script>",
  "xhtml script": '<html:script xmlns:html="http://www.w3.org/1999/xhtml">alert(1)</html:script>',
  "script in title": "<title><script>alert(1)</script></title>",
  "script in desc": "<g><desc><script>alert(1)</script></desc></g>",
  "script in metadata": "<metadata><script>alert(1)</script></metadata>",
  foreignObject: '<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">hi</div></foreignObject>',
  iframe: `<iframe src="${evil}"></iframe>`,
  onload: '<rect onload="alert(1)"/>',
  onclick: '<rect onclick="alert(1)"/>',
  ONLOAD: '<rect ONLOAD="alert(1)"/>',
  "prefixed on": '<rect ev:onload="alert(1)"/>',
  "javascript href": '<a href="javascript:alert(1)"><text>x</text></a>',
  "javascript by reference": '<a href="&#106;avascript:alert(1)"><text>x</text></a>',
  "javascript with newline": '<a xlink:href="java&#10;script:alert(1)"><text>x</text></a>',
  "other prefix href": '<a xmlns:x="http://www.w3.org/1999/xlink" x:href="javascript:alert(1)"><text>x</text></a>',
  "external image": `<image href="${evil}.png"/>`,
  "external use": `<use href="${evil}#a"/>`,
  "protocol relative use": '<use href="//evil.example/x#a"/>',
  feImage: `<filter id="f"><feImage href="${evil}.png"/></filter>`,
  "svg data URI": '<image href="data:image/svg+xml;base64,PHN2Zz4="/>',
  "duplicate href": `<use href="${evil}#a" xlink:href="#a"/>`,
  "xml base": `<g xml:base="${evil}/"><use href="#a"/></g>`,
  "import string": `<style>@import "${evil}.css"; rect { fill: red }</style>`,
  "import url": `<style>@import url(${evil}.css); rect { fill: red }</style>`,
  "import unterminated": `<style>@import url(${evil}.css)</style>`,
  "url in style element": `<style>rect { fill: url(${evil}) }</style>`,
  "quoted url in style element": `<style>rect { fill: url("${evil}") }</style>`,
  "url in style attribute": `<rect style="fill:url(${evil})"/>`,
  "url in fill": `<rect fill="url(${evil}#p)"/>`,
  "escaped url": `<style>rect { fill: \\75 rl(${evil}) }</style>`,
  "escaped url 2": `<style>rect { fill: u\\72 l(${evil}) }</style>`,
  "escaped url in attribute": `<rect fill="\\75 rl(${evil})"/>`,
  "escaped import": `<style>@\\69mport "${evil}"; rect{fill:red}</style>`,
  "comment in url": `<style>rect { fill: url(/**/${evil}) }</style>`,
  "image-set": `<style>rect { background-image: image-set("${evil}" 1x) }</style>`,
  "image-set in var": `<style>rect { --a: -webkit-image-set("${evil}" 1x) }</style>`,
  "custom property url": `<style>rect { --a: url(${evil}) }</style>`,
  expression: "<style>rect { width: expression(alert(1)) }</style>",
  "font-face": `<style>@font-face { font-family: x; src: url(${evil}) } rect { fill: red }</style>`,
  "url in media": `<style>@media screen { rect { fill: url(${evil}) } }</style>`,
  "url in keyframes": `<style>@keyframes a { to { fill: url(${evil}) } }</style>`,
  "url in nested rule": `<style>rect { & b { fill: url(${evil}) } }</style>`,
  "url in prelude": `<style>rect:not(url(${evil})) { fill: red }</style>`,
  "url in supports": `<style>@supports (background: url(${evil})) { rect { fill: red } }</style>`,
  "url split by CDATA": `<style>rect { fill: u<![CDATA[rl(${evil}) }]]></style>`,
  "url split by comment": `<style>rect { fill: u<!-- x -->rl(${evil}) }</style>`,
  "url by entity": `<style>rect { fill: &#117;rl(${evil}) }</style>`,
  "set href": `<a><set attributeName="href" to="javascript:alert(1)"/><text>x</text></a>`,
  "animate xlink href": `<use href="#a"><animate attributeName="xlink:href" values="${evil}#a"/></use>`,
  "animate url values": `<rect><animate attributeName="fill" values="url(${evil}#a);red"/></rect>`,
  "set url": `<rect><set attributeName="fill" to="url(${evil}#a)"/></rect>`,
  "style breakout in CSS": "<style>rect{fill:red}&lt;/style&gt;&lt;script&gt;alert(1)&lt;/script&gt;</style>",
  "style breakout in CDATA": "<style><![CDATA[rect{fill:red}</style><script>alert(1)</script>]]></style>",
  "style breakout in string": '<style>rect{font-family:"&lt;/style>&lt;script>alert(1)&lt;/script>"}</style>',
  "style child": "<style><script>alert(1)</script></style>",
  "pi inside": `<?xml-stylesheet href="${evil}.css"?><rect/>`,
}

const DOCUMENTS: Record<string, string> = {
  "stylesheet instruction": `<?xml-stylesheet href="${evil}.css" type="text/css"?>${wrap("<rect/>")}`,
  "billion laughs": `<!DOCTYPE svg [<!ENTITY a "http://evil.example"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;">]>${wrap("<text>&b;</text>")}`,
  "script after root": `${wrap("<rect/>")}<script>alert(1)</script>`,
  "html comment trick": wrap("<!--><img src=x onerror=alert(1)>--><rect/>"),
  "html comment trick 2": wrap("<!---><img src=x onerror=alert(1)>--><rect/>"),
  "root onload": '<svg viewBox="0 0 10 5" onload="alert(1)"></svg>',
}

const cases = [
  ...Object.entries(BODIES).map(([name, body]) => [name, wrap(body)] as const),
  ...Object.entries(DOCUMENTS),
]

describe("hostile drawings", () => {
  it.each(cases)("drawCustom: %s", (_name, text) => {
    expectHarmless(draw(text))
  })

  it.each(cases)("checkDrawing: %s", (_name, text) => {
    const checked = checkDrawing(text)
    expectHarmless(checked.text)
    expect(draw(checked.text)).toBe(draw(text))
    expect(checkDrawing(checked.text).text).toBe(checked.text)
  })

  it("keeps values from breaking out of CSS", () => {
    const svg = draw(wrap('<style>rect{fill:{{c}}}</style><rect style="fill:{{c}}"/>'), {
      c: "red}</style><script>alert(1)</script>",
    })
    expect(svg.match(/<style/g)).toHaveLength(2)
    expect(svg).not.toContain("<script")
  })
})
