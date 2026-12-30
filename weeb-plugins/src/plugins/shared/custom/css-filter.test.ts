import { describe, expect, it } from "vitest"
import { checkDrawing } from "./check"
import { draw, inside, styled, wrap } from "./test-helpers"

const IN = ":where(.c_x,.c_x *)"

describe("scoping: nothing reaches the rest of the card", () => {
  it.each([
    ["*{fill:red}", `*${IN}{fill:red}`],
    ["svg{fill:red}", `svg${IN}{fill:red}`],
    ["#svg-main{fill:red}", `#c_x__svg-main${IN}{fill:red}`],
    ["section{fill:red}", `section${IN}{fill:red}`],
    [":root{fill:red}", `.c_x${IN}{fill:red}`],
    ["body{fill:red}", `body${IN}{fill:red}`],
    [".x, section .y > text {fill:red}", `.c_x__x${IN},section .c_x__y&gt;text${IN}{fill:red}`],
    [":not(.a){fill:red}", `:not(.c_x__a)${IN}{fill:red}`],
    ["g:is(.a,#b) ~ .c + d{fill:red}", `g:is(.c_x__a,#c_x__b)~.c_x__c+d${IN}{fill:red}`],
    ["a:has(> .b){fill:red}", `a:has(&gt;.c_x__b)${IN}{fill:red}`],
    ["g:has(+rect, ~ .b text){fill:red}", `g:has(+rect,~.c_x__b text)${IN}{fill:red}`],
    ["li:nth-child(2n + 1 of .a):hover{fill:red}", `li:nth-child(2n + 1 of .c_x__a):hover${IN}{fill:red}`],
    ['[data-x="y" i]{fill:red}', `[data-x="y" i]${IN}{fill:red}`],
    ['[id="logo"]{fill:red}', `[id="c_x__logo"]${IN}{fill:red}`],
    ["[class~=bright]{fill:red}", `[class~="c_x__bright"]${IN}{fill:red}`],
    ['[class="a  b"]{fill:red}', `[class="c_x__a c_x__b"]${IN}{fill:red}`],
    ['[id^="bar-"][class|="fish"]{fill:red}', `[id^="c_x__bar-"][class|="c_x__fish"]${IN}{fill:red}`],
    ['[id$="-1"][class*="ar"]{fill:red}', `[id$="-1"][class*="ar"]${IN}{fill:red}`],
    ['[id^=""][class~="a b"]{fill:red}', `[id^=""][class~="a b"]${IN}{fill:red}`],
    [".dot/**/.lit{fill:red}", `.c_x__dot.c_x__lit${IN}{fill:red}`],
    ["g/**/ .a/* b */> .c{fill:red}", `g .c_x__a&gt;.c_x__c${IN}{fill:red}`],
    ["rect{position:fixed;z-index:9;margin:0;content:'x';overflow:visible;fill:red}", `rect${IN}{fill:red}`],
    [".fixed{fill:red}", `.c_x__fixed${IN}{fill:red}`],
    [".\\31 0{fill:red}", `.c_x__10${IN}{fill:red}`],
  ])("%s", (css, out) => {
    expect(styled(css)).toBe(out)
  })

  it.each([
    "a::before{fill:red}",
    "a:before{fill:red}",
    "a ,{fill:red}",
    "a >{fill:red}",
    "> a{fill:red}",
    "a:not(> b){fill:red}",
    "a/**/b{fill:red}",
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

  it.each([
    "@supports (transform:translateX(1px))",
    "@supports (fill:#fff) and (not (width:calc(1px + 2%)))",
    "@media (aspect-ratio:16 / 9)",
  ])("keeps what a query asks of a value: %s", (query) => {
    expect(styled(`${query}{a{fill:red}}`)).toBe(`${query}{a${IN}{fill:red}}`)
  })

  it.each([
    "@supports (fill:url(https://a.example/x))",
    "@supports (fill:image-set('a' 1x))",
    "@supports (fill:{a:b})",
    "@supports font-tech(color-COLRv1)",
  ])("drops a query with %s", (query) => {
    const result = draw(wrap(`<style>${query}{a{fill:red}}</style>`))
    expect(result.svg).toContain("<style/>")
    expect(result.removed).not.toEqual([])
  })
})

describe("two drawings in one card", () => {
  const drawing = wrap(
    "<style>@keyframes spin{to{rotate:1turn}} .a{animation:spin 2s linear infinite!important} #b{fill:url(#g)}</style>" +
      '<g id="b" class="a" style="animation-name:spin"><linearGradient id="g"/></g>'
  )
  const names = (scope: string) => new Set(draw(drawing, { scope }).svg.match(/c_(?:one|two)[\w-]*/g))

  it("share no id, class or animation name", () => {
    const one = names("c_one")
    expect([...one].sort()).toEqual(["c_one", "c_one__a", "c_one__b", "c_one__g", "c_one__spin"])
    for (const name of names("c_two")) expect(one.has(name)).toBe(false)
  })

  it("renames animations the drawing declares, and only those", () => {
    const svg = draw(drawing).svg
    expect(svg).toContain("@keyframes c_x__spin{to{rotate:1turn}}")
    expect(svg).toContain("animation:c_x__spin 2s linear infinite}")
    expect(svg).toContain('style="animation-name:c_x__spin"')
    expect(styled(".a{animation:fade 1s}")).toContain("animation:fade 1s")
  })

  it.each([
    ["linear 1s blink", "linear 1s c_x__blink"],
    ["linear 1s linear", "linear 1s c_x__linear"],
    ["1s steps(2,end) end", "1s steps(2,end) c_x__end"],
    ["1s ease-in linear,linear 2s blink", "1s ease-in c_x__linear,linear 2s c_x__blink"],
    ['"linear" 1s', '"c_x__linear" 1s'],
    ["var(--a,blink) 1s linear", "var(--a,c_x__blink) 1s linear"],
  ])("tells the name of an animation from the words that set it: %s", (written, out) => {
    const names = ["linear", "blink", "end"].map((name) => `@keyframes ${name}{to{opacity:0}}`).join("")
    expect(styled(`${names}.a{animation:${written}}`)).toContain(`{animation:${out}}`)
  })

  it("follows an animation kept in a variable", () => {
    const css = "@keyframes blink{to{opacity:0}}.a{--motion:blink 1s linear;--c:red;animation:var(--motion)}"
    expect(styled(css)).toContain("{--motion:c_x__blink 1s linear;--c:red;animation:var(--motion)}")
    expect(styled("@keyframes blink{to{opacity:0}}.a{animation-name:none,blink}")).toContain(
      "animation-name:none,c_x__blink"
    )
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
