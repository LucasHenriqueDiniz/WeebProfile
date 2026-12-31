import { describe, expect, it } from "vitest"
import { checkDrawing } from "./check"
import { DrawingError } from "./drawing-error"
import { draw, wrap } from "./test-helpers"

function codeOf(run: () => unknown): string {
  try {
    run()
    return "passed"
  } catch (error) {
    if (error instanceof DrawingError) return error.code
    throw error
  }
}

/** Processor time of this file's own process, in ms: a busy machine makes the clock run, not this. */
const spent = () => process.cpuUsage().user / 1000

const both = (text: string, values: Record<string, string> = {}) => [
  codeOf(() => draw(text, { values })),
  codeOf(() => checkDrawing(text)),
]

const chain = (length: number, link: (i: number) => string) => Array.from({ length }, (_, i) => link(i)).join("")

describe("caps", () => {
  it("refuses nested loops quickly", () => {
    const start = spent()
    expect(both(wrap("{{#repeat 400}}{{#repeat 400}}<g/>{{/}}{{/}}"))).toEqual(["too_many_repeats", "too_many_repeats"])
    expect(spent() - start).toBeLessThan(100)
  })

  it("refuses a filled text that grows too large", () => {
    const image = `data:image/png;base64,${"A".repeat(30_000)}`
    const body = wrap('{{#repeat 100}}<image href="{{image}}"/>{{/}}')
    expect(codeOf(() => draw(body, { values: { image } }))).toBe("too_large")
    expect(codeOf(() => draw(wrap('<image href="{{image}}"/>'.repeat(20)), { values: { image } }))).toBe("passed")
    expect(
      codeOf(() => draw(wrap("{{#repeat 100}}<text>{{t}}</text>{{/}}"), { values: { t: "a".repeat(6_000) } }))
    ).toBe("too_large")
  })

  it("stops loops that write nothing", () => {
    const start = spent()
    const body = wrap(`{{#repeat 2000}}${"{{a}}".repeat(20_000)}{{/}}`)
    expect(codeOf(() => draw(body))).toBe("too_large")
    const thrownAway = wrap("{{#repeat 2000}}<style>{{t}}</style>{{/}}")
    expect(codeOf(() => draw(thrownAway, { values: { t: ";".repeat(100_000) } }))).toBe("too_large")
    expect(spent() - start).toBeLessThan(NO_STALL)
  })

  it("refuses a use bomb", () => {
    const bomb =
      '<g id="a0"><rect/></g>' + chain(8, (i) => `<g id="a${i + 1}">${`<use href="#a${i}"/>`.repeat(10)}</g>`)
    expect(both(wrap(`<defs>${bomb}</defs><use href="#a8"/>`))).toEqual(["too_many_shapes", "too_many_shapes"])
  })

  const pattern = (i: number, rect: string) => `<pattern id="p${i}">${rect.repeat(10)}</pattern>`

  it("refuses a pattern bomb by attribute", () => {
    const bomb = pattern(0, "<rect/>") + chain(8, (i) => pattern(i + 1, `<rect fill="url(#p${i})"/>`))
    expect(both(wrap(`${bomb}<rect fill="url(#p8)"/>`))).toEqual(["too_many_shapes", "too_many_shapes"])
  })

  it("refuses a pattern bomb by class and by style attribute", () => {
    const styles = `<style>${chain(8, (i) => `.c${i}{fill:url(#p${i})}`)}</style>`
    const byClass = styles + pattern(0, "<rect/>") + chain(8, (i) => pattern(i + 1, `<rect class="c${i}"/>`))
    expect(both(wrap(`${byClass}<rect class="c7"/>`))).toEqual(["too_many_shapes", "too_many_shapes"])
    const byStyle = pattern(0, "<rect/>") + chain(8, (i) => pattern(i + 1, `<rect style="stroke:url(#p${i})"/>`))
    expect(both(wrap(`${byStyle}<rect style="fill:url(#p8)"/>`))).toEqual(["too_many_shapes", "too_many_shapes"])
  })

  it("counts paint that is inherited, by custom property too, and markers by vertex", () => {
    const tile = `<pattern id="t">${"<rect/>".repeat(200)}</pattern>`
    const many = "<rect/>".repeat(200)
    expect(codeOf(() => draw(wrap(`${tile}<g fill="url(#t)">${many}</g>`)))).toBe("too_many_shapes")
    expect(codeOf(() => draw(wrap(`${tile}<style>g{--p:url(#t)} rect{fill:var(--p)}</style><g>${many}</g>`)))).toBe(
      "too_many_shapes"
    )
    const marker = `<marker id="m">${"<rect/>".repeat(100)}</marker>`
    const path = `<path marker-mid="url(#m)" d="M0 0${" L1 1".repeat(1000)}"/>`
    expect(codeOf(() => draw(wrap(marker + path)))).toBe("too_many_shapes")
  })

  it("lets a cycle add nothing", () => {
    const body = '<g id="a"><use href="#a"/></g><pattern id="p"><rect fill="url(#p)"/></pattern><rect fill="url(#p)"/>'
    expect(both(wrap(body))).toEqual(["passed", "passed"])
  })

  it("refuses too many elements and too deep a tree", () => {
    expect(both(wrap("<g/>".repeat(5_001)))).toEqual(["too_many_shapes", "too_many_shapes"])
    expect(both(wrap("<g>".repeat(65) + "</g>".repeat(65)))).toEqual(["too_deep", "too_deep"])
  })
})

/** A stall is seconds or minutes: these leave room for a loaded CI machine. */
const NO_STALL = 4_000

describe("speed", () => {
  it("never stalls on the large and crooked texts", () => {
    const texts = [
      "<g " + 'a="1" '.repeat(20_000) + "<",
      "<g" + " a".repeat(50_000),
      "{{".repeat(50_000),
      '<svg viewBox="0 0 1 1">' + "<g>".repeat(30_000),
      "{{#a}}".repeat(20_000),
      "<!DOCTYPE " + "[".repeat(50_000),
      "{{" + " ".repeat(50_000),
      wrap(" ".repeat(100_000)),
      wrap(`<rect style="${"a:b;".repeat(25_000)}"/>`),
      wrap(`<style>${"a:b;".repeat(25_000)}</style>`),
      wrap(`{{${"(".repeat(50_000)}}}`),
      wrap(`<style>a{fill:${"(".repeat(50_000)}}</style>`),
    ]
    // All of them take about 0.1 s here; the bound is for each one, as the whole suite runs in parallel
    for (const text of texts) {
      for (const run of [() => draw(text), () => checkDrawing(text)]) {
        const start = spent()
        codeOf(run)
        expect(spent() - start).toBeLessThan(500)
      }
    }
  })

  it.each([
    wrap("<g" + " a".repeat(50_000)),
    wrap("{{".repeat(50_000)),
    "{{$a" + " ".repeat(50_000) + "}}",
    "{".repeat(100_000),
    "<!--".repeat(50_000),
    wrap("<!---->".repeat(30_000)) + "<!--".repeat(1_000),
    wrap(`<style>${"(".repeat(50_000)}</style>`),
    wrap(`<style>${"@media x{".repeat(10_000)}</style>`),
    wrap(`<style>a${":not(".repeat(10_000)}{}</style>`),
    wrap(`<style>${"/".repeat(100_000)}</style>`),
    wrap(`<text>${"&#".repeat(50_000)}</text>`),
    wrap(`<path d="${"1".repeat(100_000)}"/>`),
    wrap(`<g class="${"a ".repeat(50_000)}"/>`),
    wrap(`<set attributeName="x" begin="${"a.b".repeat(30_000)}+"/>`),
    wrap(`<set attributeName="x" begin="a.b${" ".repeat(50_000)}-${"1".repeat(50_000)}x"/>`),
    wrap(`<style>${"a{fill:red}".repeat(20_000)}</style>${"<rect/>".repeat(4_000)}`),
    wrap(`<style>${".a.b{fill:url(#g)}".repeat(5_000)}</style><g id="g"/>${'<rect class="a"/>'.repeat(4_000)}`),
  ])("never stalls on other shapes of trouble (%#)", (text) => {
    const start = spent()
    for (const run of [() => draw(text), () => checkDrawing(text)]) codeOf(run)
    expect(spent() - start).toBeLessThan(NO_STALL)
  })
})

describe("drawings made to hurt", () => {
  const quickly = (run: () => unknown) => {
    const start = spent()
    const code = codeOf(run)
    expect(spent() - start).toBeLessThan(NO_STALL)
    return code
  }

  it("survives very long selector lists and comment-split styles", () => {
    const selectors = wrap(`<style>${"a,".repeat(70_000)}a{fill:url(#g)}</style><g id="g"/><a/>`)
    expect(["passed", "too_many_shapes"]).toContain(quickly(() => draw(selectors)))
    const split = wrap(`<style>${"a<!---->".repeat(30_000)}</style>`)
    expect(quickly(() => checkDrawing(split))).toBe("passed")
  })

  it("stays linear", () => {
    const value = wrap(`<rect style="fill:${"a ".repeat(100_000)}"/>`)
    expect(quickly(() => draw(value))).toBe("passed")
    const entities = wrap(`<style>${"@import&#59;".repeat(18_000)}</style>`)
    expect(quickly(() => checkDrawing(entities))).toBe("passed")
    const masked = wrap(`<use href="{{${"a".repeat(100_000)}}}x"/>`.replace("aaa", "a|1"))
    quickly(() => checkDrawing(masked))
    expect(quickly(() => checkDrawing(wrap(`<use href="${"{{a}}".repeat(20_000)}x"/>`)))).toBe("passed")
    const rules = `.x${".a".repeat(30_000)}{fill:url(#g)}` + `b{${"fill:url(#g);".repeat(100)}}`
    const many = wrap(`<style>${rules}</style><g id="g"/>${'<g class="a x"/>'.repeat(4_000)}`)
    quickly(() => draw(many))
    const both = wrap(
      `<style>${"b,".repeat(5_000)}b{${Array.from({ length: 5_000 }, (_, i) => `fill:url(#g${i});`).join("")}}</style>`
    )
    quickly(() => draw(both))
  })

  it("writes no character XML refuses", () => {
    const body = '<style>.a\\fffe {font-family:"\\ffff x", b\\fffe}</style><rect class="a" style="font-family:\\fffe"/>'
    expect(draw(wrap(body)).svg).not.toMatch(/[\ud800-\udfff\ufffe\uffff]/)
  })
})
