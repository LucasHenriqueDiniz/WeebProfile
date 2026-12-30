import { describe, expect, it } from "vitest"
import { checkDrawing } from "./check"
import { draw, inside, styled, wrap } from "./test-helpers"

const IN = ":where(.c-x,.c-x *)"

describe("scoping: nothing reaches the rest of the card", () => {
  it.each([
    ["*{fill:red}", `*${IN}{fill:red}`],
    ["svg{fill:red}", `svg${IN}{fill:red}`],
    ["#svg-main{fill:red}", `#c-x-svg-main${IN}{fill:red}`],
    ["section{fill:red}", `section${IN}{fill:red}`],
    [":root{fill:red}", `.c-x${IN}{fill:red}`],
    ["body{fill:red}", `body${IN}{fill:red}`],
    [".x, section .y > text {fill:red}", `.c-x-x${IN},section .c-x-y&gt;text${IN}{fill:red}`],
    [":not(.a){fill:red}", `:not(.c-x-a)${IN}{fill:red}`],
    ["g:is(.a,#b) ~ .c + d{fill:red}", `g:is(.c-x-a,#c-x-b)~.c-x-c+d${IN}{fill:red}`],
    ["a:has(> .b){fill:red}", ""],
    ["li:nth-child(2n + 1 of .a):hover{fill:red}", `li:nth-child(2n + 1 of .c-x-a):hover${IN}{fill:red}`],
    ['[data-x="y" i]{fill:red}', `[data-x="y" i]${IN}{fill:red}`],
    ["rect{position:fixed;z-index:9;margin:0;content:'x';overflow:visible;fill:red}", `rect${IN}{fill:red}`],
    [".fixed{fill:red}", `.c-x-fixed${IN}{fill:red}`],
    [".\\31 0{fill:red}", `.c-x-10${IN}{fill:red}`],
  ])("%s", (css, out) => {
    expect(styled(css)).toBe(out)
  })

  it.each([
    "a::before{fill:red}",
    "a:before{fill:red}",
    "a ,{fill:red}",
    "a >{fill:red}",
    "& b{fill:red}",
    "a|b{fill:red}",
    ":host{fill:red}",
    "}{fill:red}",
  ])("drops %s", (css) => {
    expect(styled(css)).toBe("")
    expect(draw(wrap(`<style>${css}</style>`)).removed[0]?.kind).toBe("css")
  })

  it("drops nested rules and at-rules it does not keep", () => {
    const result = draw(wrap("<style>@namespace x 'y';@page{margin:0} a{& b{fill:red}fill:blue}</style>"))
    expect(result.svg).toContain(`a${IN}{fill:blue}`)
    expect(result.removed).toEqual([
      { kind: "css", name: "@namespace" },
      { kind: "css", name: "@page" },
      { kind: "css", name: "nested rule" },
    ])
  })

  it("keeps media and supports queries, to a depth", () => {
    expect(styled("@media screen and (min-width: 100px){a{fill:red}}")).toBe(
      `@media screen and (min-width: 100px){a${IN}{fill:red}}`
    )
    expect(styled("@supports (display:grid) and (not (fill:red)){a{fill:red}}")).toBe(
      `@supports (display:grid) and (not (fill:red)){a${IN}{fill:red}}`
    )
    expect(styled("@media (100px &lt;= width &lt; 200px){a{fill:red}}")).toContain("(100px &lt;= width &lt; 200px)")
    expect(styled("@media a{".repeat(5) + "a{fill:red}" + "}".repeat(5))).toBe("")
  })
})

describe("two drawings in one card", () => {
  const drawing = wrap(
    "<style>@keyframes spin{to{rotate:1turn}} .a{animation:spin 2s linear infinite!important} #b{fill:url(#g)}</style>" +
      '<g id="b" class="a" style="animation-name:spin"><linearGradient id="g"/></g>'
  )
  const names = (scope: string) => new Set(draw(drawing, { scope }).svg.match(/c-(?:one|two)[\w-]*/g))

  it("share no id, class or animation name", () => {
    const one = names("c-one")
    expect([...one].sort()).toEqual(["c-one", "c-one-a", "c-one-b", "c-one-g", "c-one-spin"])
    for (const name of names("c-two")) expect(one.has(name)).toBe(false)
  })

  it("renames animations the drawing declares, and only those", () => {
    const svg = draw(drawing).svg
    expect(svg).toContain("@keyframes c-x-spin{to{rotate:1turn}}")
    expect(svg).toContain("animation:c-x-spin 2s linear infinite}")
    expect(svg).toContain('style="animation-name:c-x-spin"')
    expect(styled(".a{animation:fade 1s}")).toContain("animation:fade 1s")
  })
})

describe("values", () => {
  it("keeps what draws", () => {
    expect(
      styled(
        "a{--w: 2px;fill:#FFF !important;width:calc((1px + 2px) * var(--w, 3));transform:translate(1px,-2px) rotate(3deg);" +
          "filter:drop-shadow(0 0 2px rgb(0 0 0 / 50%));font-family:'My Font', sans-serif;-webkit-animation-delay:-2s}"
      )
    ).toBe(
      `a${IN}{--w:2px;fill:#FFF!important;width:calc((1px + 2px) * var(--w,3));transform:translate(1px,-2px) rotate(3deg);` +
        `filter:drop-shadow(0 0 2px rgb(0 0 0 / 50%));font-family:"My Font",sans-serif;-webkit-animation-delay:-2s}`
    )
  })

  it.each([
    ["fill:image-set('a' 1x)", "css", "image-set"],
    ["fill:attr(data-x)", "css", "attr"],
    ["fill:env(x)", "css", "env"],
    ["fill:url(https://a.example/x)", "link", "https://a.example/x"],
    ["fill:url('//a.example')", "link", "//a.example"],
    ["fill:\\75 rl(x.png)", "link", "x.png"],
    ["fill:javascript:alert(1)", "link", "javascript:"],
  ])("drops the declaration %s and says so", (declaration, kind, name) => {
    const result = draw(wrap(`<rect style="${declaration};stroke:red"/>`))
    expect(result.svg).toContain('<rect style="stroke:red"/>')
    expect(result.removed).toEqual([{ kind, name }])
  })

  it.each(["fill:{a:b}", "fill:[a]", "fill:(1)", "fill:red ! x", "fill:red &lt; 1", "fill:", "nope:red"])(
    "drops %s without breaking the rest",
    (declaration) => {
      expect(inside(`<rect style="${declaration};stroke:red"/>`)).toBe('<rect style="stroke:red"/>')
    }
  )
})

describe("what is cut before storing is also left out of the card", () => {
  it.each([
    '[data-x="&lt;b"]{fill:red}',
    '@keyframes "&lt;b"{to{fill:red}}',
    '@keyframes "javascript:x"{to{fill:red}}',
    ".a\\3c b{fill:red}",
    "rect{--a\\3c b:1}",
    "@media a\\3c b{rect{fill:red}}",
  ])("%s", (css) => {
    const text = wrap(`<style>${css}</style>`)
    expect(draw(checkDrawing(text).text).svg).toBe(draw(text).svg)
    expect(styled(css)).toBe("")
  })
})
