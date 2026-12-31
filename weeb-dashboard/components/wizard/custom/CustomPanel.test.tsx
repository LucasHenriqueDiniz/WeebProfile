// @vitest-environment jsdom
import { act, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import i18n from "i18next"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import type { CustomOptions, DrawingValues } from "@weeb/weeb-plugins/custom"
import { PluginManager } from "@weeb/weeb-plugins/plugins/manager"
import { readSampleValues } from "@/lib/preview/sample-values"
import { aiRequest } from "@/lib/custom/ai-request"
import { setUpEnglish } from "@/lib/test-i18n"
import { CustomPanel, type CustomPanelProps } from "./CustomPanel"
import { WhoseData, type ValuesStatus } from "./WhoseData"

// jsdom has no canvas: a picture comes out as `UPLOADED`, and anything else is refused
vi.mock("@/lib/utils/prepare-picture", () => ({
  prepareImage: vi.fn(async (file: File) => {
    if (!file.type.startsWith("image/")) throw new Error("errorType")
    return UPLOADED
  }),
}))

const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
const { UPLOADED } = vi.hoisted(() => ({
  UPLOADED:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWmMIQAAAABJRU5ErkJggg==",
}))

const source = PluginManager.getInstance().get("github")!.custom!
const designs = source.designs.map(({ id, name, half }) => ({ id, name, picture: half, code: half }))
const MINE = `<svg viewBox="0 0 415 200"><rect width="415" height="200" fill="{{$sky "Sky" = #102030}}"/><text x="10" y="30">{{$title "Title" = Hello}} {{followers}}</text><text x="10" y="60">{{$n "Count" = 5}} {{$what "What" = @followers}}</text></svg>`

let sample: DrawingValues
let root: Root
let page: HTMLElement
let onChange: ReturnType<typeof vi.fn<(options: CustomOptions) => void>>
/** What the card holds, merged as the store merges it. */
let card: CustomOptions

beforeAll(async () => {
  await setUpEnglish()
  sample = await readSampleValues("github", { username: "octocat" })
})
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  Element.prototype.scrollIntoView = () => {}
  Element.prototype.hasPointerCapture = () => false
  page = document.createElement("div")
  document.body.replaceChildren(page)
  root = createRoot(page)
  onChange = vi.fn()
})
afterEach(async () => {
  await act(async () => root.unmount())
  await i18n.changeLanguage("en")
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Another scope per card, or one test would find the unsaved code of another. */
let scopes = 0

/** The panel's props, and whose data the card of a plugin says is on top. */
type Props = Partial<CustomPanelProps> & {
  status?: ValuesStatus
  problem?: string
  onFillAccount?: () => void
  onRetry?: () => void
}

function Card({ initial, props }: { initial: CustomOptions; props: Props }) {
  const [options, setOptions] = useState(initial)
  card = options
  const { status = "ready", problem, onFillAccount, onRetry = () => {}, ...panel } = props
  const values = panel.values ?? sample
  return (
    <CustomPanel
      pluginName="GitHub"
      designs={designs}
      items={source.items}
      sample={sample}
      values={sample}
      pictureValues={sample}
      real={status === "ready" && !onFillAccount}
      notice={<WhoseData status={status} problem={problem} onFillAccount={onFillAccount} onRetry={onRetry} />}
      request={(idea) =>
        aiRequest({ plugin: "GitHub", values, items: source.items, idea, width: 415, language: "English" })
      }
      memory={`c_test${scopes}`}
      idea="A garden"
      width={415}
      scope={`c_test${scopes}`}
      theme={THEME}
      {...panel}
      options={options}
      onChange={(next) => {
        onChange(next)
        setOptions((current) => ({ ...current, ...next }))
      }}
    />
  )
}
const THEME = {}

const open = async (initial: CustomOptions = {}, props: Props = {}) => {
  scopes++
  await act(async () => root.render(<Card initial={initial} props={props} />))
}

/** The panel is left, and opens again with this on the card. */
const comeBack = async (initial: CustomOptions, props: Props = {}) => {
  await act(async () => root.unmount())
  root = createRoot(page)
  await act(async () => root.render(<Card initial={initial} props={props} />))
}

const all = <E extends Element = HTMLElement>(selector: string) => [...page.querySelectorAll<E>(selector)]
const button = (text: string) => all("button").find((each) => each.textContent?.trim() === text)!
const press = (element: Element) => act(async () => (element as HTMLElement).click())
const type = (field: Element, value: string) =>
  act(async () => {
    const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
    Object.getOwnPropertyDescriptor(prototype.prototype, "value")!.set!.call(field, value)
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
const wait = () => act(async () => void vi.advanceTimersByTime(300))
const tile = (name: string) => all("li > button[aria-pressed]").find((each) => each.textContent === name)!
const colorInput = (name: string) =>
  all("label")
    .find((label) => label.textContent === name)!
    .querySelector<HTMLInputElement>('input[type="color"]')!
const codeField = () => page.querySelector<HTMLTextAreaElement>('textarea[aria-label="Code of the drawing"]')!
const answerField = () => page.querySelector<HTMLTextAreaElement>('textarea[placeholder="<svg …"]')!
const said = () =>
  all('[role="status"]')
    .map((each) => each.textContent)
    .join("\n")

describe("the gallery", () => {
  it("puts a design on the card with one press and keeps what was changed in the other", async () => {
    await open()
    expect(tile("City").getAttribute("aria-pressed")).toBe("true")
    await type(colorInput("Sky"), "#ff0000")
    expect(card.custom_fields).toEqual({ sky: "#ff0000" })

    await press(tile("Garden"))
    expect(card).toMatchObject({ custom_design: "garden" })
    expect(card.custom_fields).toEqual({})
    await press(tile("City"))
    expect(card).toMatchObject({ custom_design: "city", custom_fields: { sky: "#ff0000" } })
  })

  it("keeps the settings of the person's drawing apart while a design is shown", async () => {
    vi.useFakeTimers()
    const settings = { sky: "#abcdef", title: "Mine" }
    await open({ custom_design: "own", custom_svg: MINE, custom_fields: settings })
    await press(tile("City"))
    // Saved now, the card has them, and nothing was written into the drawing
    expect(card).toMatchObject({ custom_design: "city", custom_own_fields: settings })
    expect(card.custom_fields).toEqual({})
    expect(card.custom_svg).toBe(MINE)
    await press(tile("Your drawing"))
    expect(card.custom_fields).toEqual(settings)
    expect(card.custom_own_fields).toBeUndefined()
    expect(colorInput("Sky").value).toBe("#abcdef")

    // And code with a mistake is still found after that, and after the panel is left
    await press(button("See the code"))
    await type(codeField(), "<svg>")
    await wait()
    await press(tile("City"))
    const left = card
    await act(async () => root.unmount())
    root = createRoot(page)
    await act(async () => root.render(<Card initial={left} props={{}} />))
    await press(tile("Your drawing"))
    await press(button("See the code"))
    expect(codeField().value).toBe("<svg>")
  })

  it("knows what was set in each design after the panel is left, while the card is the same", async () => {
    await open({}, faced())
    await type(colorInput("Paint"), "#111111")
    await press(tile("Other"))
    await comeBack(JSON.parse(JSON.stringify(card)), faced())
    await press(tile("Faced"))
    expect(card.custom_fields).toEqual({ paint: "#111111" })

    // Another card, a new one say, that is remembered under the same name
    await press(tile("Other"))
    await comeBack({}, faced())
    await press(tile("Other"))
    expect(card.custom_fields).toEqual({})
    await press(tile("Faced"))
    expect(card.custom_fields).toEqual({})
  })

  it("has no key for a drawing of the person's without settings", async () => {
    await open({ custom_design: "own", custom_svg: MINE })
    await press(tile("City"))
    expect(card.custom_own_fields).toBeUndefined()
  })

  it("shows the person's drawing only when there is one", async () => {
    await open()
    expect(tile("Your drawing")).toBeUndefined()
    await act(async () => root.unmount())
    root = createRoot(page)
    await open({ custom_design: "own", custom_svg: MINE })
    expect(tile("Your drawing").getAttribute("aria-pressed")).toBe("true")
  })

  it("names the settings of a design in the reader's language", async () => {
    await i18n.changeLanguage("pt")
    await open()
    expect(colorInput("Céu")).toBeTruthy()
  })
})

describe("the settings", () => {
  const own = { custom_design: "own", custom_svg: MINE }

  it("stores a color, a text, a number and a choice of data", async () => {
    await open(own)
    await type(colorInput("Sky"), "#abcdef")
    const text = all<HTMLInputElement>('input[maxlength="200"]')[0]!
    await type(text, "My year")
    await press(page.querySelector('input[type="number"]')!.nextElementSibling!)
    const select = page.querySelector<HTMLElement>('[role="combobox"]')!
    await act(async () => void select.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    const choice = [...document.querySelectorAll('[role="option"]')].find((each) =>
      each.textContent?.startsWith("Following: ")
    )!
    await act(async () => void choice.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    expect(card.custom_fields).toEqual({ sky: "#abcdef", title: "My year", n: 6, what: "@following" })
  })

  it("ties each setting to its name, whatever the drawing calls it", async () => {
    await open(own)
    const names = all<HTMLLabelElement>("label[for]").filter((label) =>
      ["Title", "Count", "What"].includes(label.textContent!)
    )
    expect(names.map((label) => [label.textContent, !!label.control])).toEqual([
      ["Title", true],
      ["Count", true],
      ["What", true],
    ])
  })

  const choose = async (label: string) => {
    await act(
      async () =>
        void page
          .querySelector('[role="combobox"]')!
          .dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    )
    const choice = [...document.querySelectorAll('[role="option"]')].find((each) =>
      each.textContent?.startsWith(label)
    )!
    await act(async () => void choice.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
  }

  it("changes the text that only says which number is shown along with the number", async () => {
    await open()
    await choose("Pull requests: ")
    expect(card.custom_fields).toEqual({ number: "@pull_requests", caption: "pull requests" })
    await choose("Contributions: ")
    expect(card.custom_fields).toEqual({})

    // One of the person's own stays
    await type(all<HTMLInputElement>('input[maxlength="200"]')[0]!, "all in 2026")
    await choose("Followers: ")
    expect(card.custom_fields).toEqual({ number: "@followers", caption: "all in 2026" })
  })

  it("does it in the reader's language too, and in code with a mistake", async () => {
    vi.useFakeTimers()
    await i18n.changeLanguage("pt")
    const svg = MINE.replace("Hello", "seguidores")
    await open({ custom_design: "own", custom_svg: svg })
    await press(button("Ver o código"))
    await type(page.querySelector("textarea")!, svg.replace("</svg>", "<g></svg>"))
    await wait()
    await choose("Estrelas: ")
    expect(card.custom_fields).toEqual({ what: "@stars", title: "estrelas" })
    expect(page.querySelector("textarea")!.value).toContain('{{$what "What" = @stars}}')
    expect(page.querySelector("textarea")!.value).toContain('{{$title "Title" = estrelas}}')
  })

  it("does not store the declared value, and goes back to the original", async () => {
    await open(own)
    expect(button("Back to the original")).toBeUndefined()
    await type(colorInput("Sky"), "#abcdef")
    await type(colorInput("Sky"), "#102030")
    expect(card.custom_fields).toEqual({})

    await type(colorInput("Sky"), "#abcdef")
    await press(button("Back to the original"))
    expect(card.custom_fields).toEqual({})
  })

  it("has no block for a drawing without settings", async () => {
    await open({ custom_design: "own", custom_svg: '<svg viewBox="0 0 415 100"/>' })
    expect(page.textContent).not.toContain("Make it yours")
  })
})

describe("asking an AI", () => {
  const start = async (initial: CustomOptions = {}) => {
    const copied = vi.fn(async (_text: string) => {})
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: copied } })
    await open(initial)
    await press(all("button[aria-controls]")[0]!)
    return copied
  }
  const good = `<svg viewBox="0 0 415 200"><text x="10" y="30">{{followers}}</text></svg>`

  it("copies a request with the idea and the variables", async () => {
    const copied = await start()
    await type(page.querySelector('textarea[placeholder="A garden"]')!, "A rocket")
    await press(button("Copy the request"))
    const request = copied.mock.calls[0]![0]
    expect(request).toContain("My idea: A rocket")
    expect(request).toContain("followers = ")
    expect(request).toContain("MY GITHUB VARIABLES")
    expect(request).not.toMatch(/ghp_|data:|essentialConfig|\bpat\b/)
    expect(button("Copied")).toBeTruthy()
  })

  it.each([
    ["the sample's", { values: {}, sample: {} }],
    ["the person's", { loading: true }],
  ])("waits for the variables it names: %s", async (_whose, props) => {
    await open({}, props)
    await press(all("button[aria-controls]")[0]!)
    expect((button("Copy the request") as HTMLButtonElement).disabled).toBe(true)
  })

  it("asks for the plugin's idea when none is typed", async () => {
    const copied = await start()
    await press(button("Copy the request"))
    expect(copied.mock.calls[0]![0]).toContain("My idea: A garden")
  })

  it("leaves the request selected when the browser refuses to copy", async () => {
    await start()
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("no")) } })
    await press(button("Copy the request"))
    const byHand = page.querySelector<HTMLTextAreaElement>("textarea[readonly]")!
    expect(byHand.value).toContain("RULES")
    expect(document.activeElement).toBe(byHand)
    expect(byHand.selectionEnd).toBe(byHand.value.length)
  })

  it("takes the drawing out of an answer with words and fences, and can undo", async () => {
    await start({ custom_design: "garden", custom_fields: { sky: "#000000" } })
    await type(answerField(), `Here it is:\n\n\`\`\`svg\n${good}\n\`\`\`\n\nEnjoy!`)
    expect(card).toEqual({ custom_design: "own", custom_svg: good, custom_fields: {} })
    expect(said()).toContain("This is your drawing now.")
    expect(document.activeElement).toBe(tile("Your drawing"))
    expect(all("button[aria-controls]")[0]!.getAttribute("aria-expanded")).toBe("false")

    await press(button("Undo"))
    expect(card).toEqual({ custom_design: "garden", custom_svg: undefined, custom_fields: { sky: "#000000" } })
    expect(button("Undo")).toBeUndefined()
  })

  it("says the line of a broken answer, offers the request to fix it and stores nothing", async () => {
    const copied = await start()
    await type(answerField(), `<svg viewBox="0 0 415 200">\n<g>\n{{#languages}}\n</g>\n</svg>`)
    expect(onChange).not.toHaveBeenCalled()
    expect(said()).toContain("The drawing came with a mistake.")
    expect(said()).toContain("Line 3: {{#languages}} was opened and never closed.")
    await press(button("Copy the request to fix it"))
    expect(copied.mock.calls[0]![0]).toContain("There is a mistake on line 3: {{#languages}} is never closed")
  })

  it("finds a broken answer again after the panel is left, until a good one", async () => {
    await start()
    const broken = '<svg viewBox="0 0 415 200"><g></svg>'
    await type(answerField(), broken)
    await comeBack({})
    await press(all("button[aria-controls]")[0]!)
    expect(answerField().value).toBe(broken)
    expect(said()).toContain("The drawing came with a mistake.")
    expect(onChange).not.toHaveBeenCalled()

    await type(answerField(), good)
    await comeBack(card)
    await press(all("button[aria-controls]")[0]!)
    expect(answerField().value).toBe("")
    expect(said()).not.toContain("The drawing came with a mistake.")

    // Over another card, remembered under the same name, it is gone
    await type(answerField(), broken)
    await comeBack({ custom_design: "city" })
    await press(all("button[aria-controls]")[0]!)
    expect(answerField().value).toBe("")
  })

  it("says when there is no drawing yet", async () => {
    await start()
    await type(answerField(), "Sure! Here is an idea.")
    expect(said()).toContain("No drawing in there yet")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("stores a hostile answer clean and says what went out", async () => {
    await start()
    await type(
      answerField(),
      `<svg viewBox="0 0 415 200" onload="x()"><script>fetch("//evil")</script><rect width="1" height="1"/></svg>`
    )
    expect(card.custom_svg).toBe(`<svg viewBox="0 0 415 200"><rect width="1" height="1"/></svg>`)
    expect(said()).toContain("Taken out of the drawing")
    expect(said()).toContain("script")
    expect(said()).toContain("onload")
    expect(button("Undo")).toBeTruthy()
  })
})

describe("the code", () => {
  const show = () => press(button("See the code"))

  it("can only be read for a design of the gallery", async () => {
    await open()
    await show()
    expect(codeField().readOnly).toBe(true)
    expect(page.textContent).toContain("This drawing belongs to the gallery")
    expect(page.textContent).not.toContain("What you can use")
    expect(page.querySelector('pre [data-tag="field"]')).toBeTruthy()
  })

  it("copies a design with its settings written in", async () => {
    await open({ custom_fields: { sky: "#123456" } })
    await show()
    await press(button("Make a copy"))
    expect(card.custom_design).toBe("own")
    expect(card.custom_fields).toEqual({})
    expect(card.custom_svg).toContain('{{$sky "Sky" = #123456}}')
    expect(codeField().readOnly).toBe(false)

    await press(button("Undo"))
    expect(card).toEqual({ custom_design: undefined, custom_svg: undefined, custom_fields: { sky: "#123456" } })
    expect(tile("Your drawing")).toBeUndefined()
  })

  it("replaces the person's drawing with a copy, which can be undone", async () => {
    await open({ custom_design: "city", custom_svg: MINE })
    await show()
    await press(button("Replace my drawing with this copy"))
    expect(card.custom_svg).not.toBe(MINE)
    await press(button("Undo"))
    expect(card).toMatchObject({ custom_design: "city", custom_svg: MINE })
  })

  it("keeps the last drawing that worked while the text has a mistake, and keeps what was typed", async () => {
    vi.useFakeTimers()
    await open({ custom_design: "own", custom_svg: MINE })
    await show()
    const broken = MINE.replace("</svg>", "<g></svg>")
    await type(codeField(), broken)
    await wait()
    expect(onChange).not.toHaveBeenCalled()
    expect(codeField().value).toBe(broken)
    expect(page.textContent).toContain("Line 1: <g> was opened and never closed.")
    expect(page.textContent).toContain("The card keeps the last drawing that worked.")
    await act(async () => void codeField().dispatchEvent(new FocusEvent("focusout", { bubbles: true })))
    expect(codeField().value).toBe(broken)

    // Closed and opened again, and after another design: it is still there
    await press(button("Close the code"))
    expect(said()).toContain("The card keeps the last drawing that worked.")
    await press(button("Go to line 1"))
    expect(codeField().value).toBe(broken)
    await press(tile("City"))
    await press(tile("Your drawing"))
    expect(codeField().value).toBe(broken)

    await type(codeField(), MINE.replace("Hello", "Fixed"))
    await wait()
    expect(card.custom_svg).toContain("Fixed")
    expect(page.textContent).not.toContain("never closed")
  })

  it("finds the code with a mistake and the idea again after the panel is left", async () => {
    vi.useFakeTimers()
    const initial = { custom_design: "own", custom_svg: MINE }
    await open(initial)
    await show()
    await type(codeField(), "<svg>")
    await wait()
    await press(all("button[aria-controls]")[0]!)
    await type(page.querySelector('textarea[placeholder="A garden"]')!, "A rocket")
    await act(async () => root.unmount())

    root = createRoot(page)
    await act(async () => root.render(<Card initial={initial} props={{}} />))
    expect(said()).toContain("The card keeps the last drawing that worked.")
    await show()
    expect(codeField().value).toBe("<svg>")
    await press(all("button[aria-controls]")[0]!)
    expect(page.querySelector<HTMLTextAreaElement>('textarea[placeholder="A garden"]')!.value).toBe("A rocket")
  })

  it("stores what was typed when the panel is left before the pause", async () => {
    vi.useFakeTimers()
    await open({ custom_design: "own", custom_svg: MINE })
    await show()
    await type(codeField(), MINE.replace("Hello", "Quick"))
    await act(async () => root.unmount())
    expect(onChange.mock.lastCall![0].custom_svg).toContain("Quick")
    root = createRoot(page)
  })

  it("writes the settings of an own drawing into its text, and does not move the card for reading it", async () => {
    await open({ custom_design: "own", custom_svg: MINE, custom_fields: { sky: "#abcdef" } })
    await show()
    expect(codeField().value).toContain('{{$sky "Sky" = #abcdef}}')
    expect(onChange).not.toHaveBeenCalled()
  })

  it("does not put the cleaned text in place of the one being typed", async () => {
    vi.useFakeTimers()
    await open({ custom_design: "own", custom_svg: MINE })
    await show()
    const hostile = MINE.replace("</svg>", "<script>1</script></svg>")
    await type(codeField(), hostile)
    await wait()
    expect(card.custom_svg).toBe(MINE)
    expect(codeField().value).toBe(hostile)
    expect(said()).toContain("script")
  })

  it("puts a variable where the cursor is, and a loop with the cursor inside", async () => {
    await open({ custom_design: "own", custom_svg: '<svg viewBox="0 0 415 100"><text></text></svg>' })
    await show()
    const field = codeField()
    const at = field.value.indexOf("</text>")
    await act(async () => {
      field.focus()
      field.setSelectionRange(at, at)
      document.dispatchEvent(new Event("selectionchange"))
      field.dispatchEvent(new Event("keyup", { bubbles: true }))
    })
    await act(async () => void field.dispatchEvent(new FocusEvent("focusout", { bubbles: true })))
    const chip = (text: string) => all("li button, div > button").find((each) => each.textContent?.startsWith(text))!
    await press(chip("followers"))
    expect(codeField().value).toBe('<svg viewBox="0 0 415 100"><text>{{followers}}</text></svg>')
    expect(codeField().selectionStart).toBe(at + "{{followers}}".length)

    await press(chip("{{#languages}}"))
    expect(codeField().value).toContain("{{followers}}{{#languages 5}}\n  \n{{/languages}}</text>")
    expect(codeField().value.slice(0, codeField().selectionStart).endsWith("{{#languages 5}}\n  ")).toBe(true)
  })

  it.each([
    ["en", "See the code", "{{followrs}} does not exist in GitHub", "Line 2: {{/x}} closes something"],
    ["pt", "Ver o código", "{{followrs}} não existe no GitHub", "Linha 2: {{/x}} fecha algo"],
    ["es", "Ver el código", "{{followrs}} no existe en GitHub", "{{/x}}"],
  ])("writes braces whole in %s", async (language, showLabel, unknown, mistake) => {
    vi.useFakeTimers()
    await i18n.changeLanguage(language)
    await open({ custom_design: "own", custom_svg: '<svg viewBox="0 0 415 100"><text>{{followrs}}</text></svg>' })
    expect(said()).toContain(unknown)
    await press(button(showLabel))
    await type(page.querySelector("textarea")!, '<svg viewBox="0 0 415 100">\n{{/x}}</svg>')
    await wait()
    expect(page.textContent).toContain(mistake)
  })

  it("says a name the account has empty, only with the person's own data", async () => {
    const drawing = '<svg viewBox="0 0 415 100"><text>{{bio}}</text></svg>'
    const values = { ...sample, bio: "" }
    await open({ custom_design: "own", custom_svg: drawing }, { values })
    expect(said()).toContain("{{bio}} is empty today")
    await act(async () => root.unmount())
    root = createRoot(page)
    await open({ custom_design: "own", custom_svg: drawing }, { values, status: "sample" })
    expect(said()).not.toContain("is empty")
  })
})

describe("whose data", () => {
  it("offers to try again, with the plugin's own message", async () => {
    const onRetry = vi.fn()
    await open({}, { status: "failed", problem: "User not found", onRetry })
    expect(said()).toContain("yours could not be read")
    expect(page.textContent).toContain("User not found")
    await press(button("Try again"))
    expect(onRetry).toHaveBeenCalled()
  })

  it("goes to the field that is missing", async () => {
    const onFillAccount = vi.fn()
    await open({}, { status: "sample", onFillAccount })
    expect(said()).toContain("until you fill in your account")
    await press(button("Fill it in"))
    expect(onFillAccount).toHaveBeenCalled()
  })

  it("says the drawing of a design that is gone", async () => {
    await open({ custom_design: "gone" })
    expect(said()).toContain("no longer in the gallery")
  })
})

/** A drawing with a setting of each kind that is the card's: a color and a picture. */
const FACED = `<svg viewBox="0 0 415 200"><rect width="415" height="200" fill="{{$tint "Tint" = @color}}"/><image href="{{$face "Face" = @avatar}}" width="40" height="40"/><text x="10" y="30" fill="{{$paint "Paint" = #000000}}">{{$word "Word" = color}} {{$what "What" = @followers}}</text></svg>`
const OTHER = `<svg viewBox="0 0 415 200"><rect width="415" height="200" fill="{{$back "Back" = @color}}"/><text fill="{{$paint "Paint" = #000000}}">{{$word "Word" = color}}</text></svg>`
const TWO = [
  { id: "faced", name: "Faced", picture: FACED, code: FACED },
  { id: "other", name: "Other", picture: OTHER, code: OTHER },
]
const faced = () => ({ designs: TWO, values: { ...sample, color: "#123456", avatar: PIXEL } })

const named = (label: string) => all("button").find((each) => each.getAttribute("aria-label") === label)!
const fileInput = () => page.querySelector<HTMLInputElement>('input[type="file"]')!
const choosePicture = (type = "image/png") =>
  act(async () => {
    const input = fileInput()
    Object.defineProperty(input, "files", { configurable: true, value: [new File(["x"], "me", { type })] })
    input.dispatchEvent(new Event("change", { bubbles: true }))
  })

describe("the colors and pictures of a setting", () => {
  it("has a color tile that starts as the variable's, stores a hex and goes back", async () => {
    await open({}, faced())
    expect(colorInput("Tint").value).toBe("#123456")
    expect(named("Back to the original: Tint")).toBeUndefined()

    await type(colorInput("Tint"), "#ff0000")
    expect(card.custom_fields).toEqual({ tint: "#ff0000" })
    await press(named("Back to the original: Tint"))
    expect(card.custom_fields).toEqual({})
    expect(colorInput("Tint").value).toBe("#123456")
    // A text that happens to say the variable's name is left alone
    expect(card.custom_fields).not.toHaveProperty("word")
  })

  it("has a picture tile that takes an upload, shows it and goes back", async () => {
    await open({}, faced())
    const tileImage = () => button("Face").querySelector("img")?.getAttribute("src")
    expect(tileImage()).toBe(PIXEL)

    await choosePicture()
    expect(card.custom_fields).toEqual({ face: UPLOADED })
    expect(tileImage()).toBe(UPLOADED)
    await press(named("Back to the original: Face"))
    expect(card.custom_fields).toEqual({})
  })

  it("says why a file that is not a picture is refused", async () => {
    await open({}, faced())
    await choosePicture("text/plain")
    expect(page.querySelector('[role="alert"]')!.textContent).toContain("PNG")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("is still a picture tile when only the sample has one", async () => {
    const example = { ...sample, color: "#123456", avatar: PIXEL }
    await open({}, { designs: TWO, sample: example, values: { ...example, avatar: undefined } })
    expect(button("Face")).toBeTruthy()
    expect(button("Face").querySelector("img")).toBeNull()
  })

  it("leaves colors out of the list of data", async () => {
    await open({}, faced())
    await act(
      async () =>
        void page
          .querySelector('[role="combobox"]')!
          .dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    )
    const choices = [...document.querySelectorAll('[role="option"]')].map((each) => each.textContent)
    expect(choices.some((each) => each?.startsWith("Followers"))).toBe(true)
    expect(choices.some((each) => each?.toLowerCase().startsWith("color"))).toBe(false)
  })

  it("takes the color along to the next design, and the reset too", async () => {
    await open({}, faced())
    await type(colorInput("Tint"), "#ff0000")
    await type(colorInput("Paint"), "#00ff00")
    await press(tile("Other"))
    // The color of the site goes along; a plain color and a text stay with their design
    expect(card.custom_fields).toEqual({ back: "#ff0000" })

    await press(named("Back to the original: Back"))
    await press(tile("Faced"))
    expect(card.custom_fields).toEqual({ paint: "#00ff00" })
  })

  it("keeps an uploaded picture through a copy, typed code and leaving, never in the text", async () => {
    vi.useFakeTimers()
    await open({}, faced())
    await choosePicture()

    await press(button("See the code"))
    await press(button("Make a copy"))
    expect(card.custom_fields).toEqual({ face: UPLOADED })
    expect(card.custom_svg).toContain("@avatar")

    await type(codeField(), codeField().value.replace("<text", '<text font-size="20"'))
    await wait()
    expect(card.custom_svg).toContain('font-size="20"')
    expect(card.custom_fields).toEqual({ face: UPLOADED })

    await press(tile("Other"))
    expect(card.custom_fields).toEqual({})
    await press(tile("Your drawing"))
    expect(card.custom_fields).toEqual({ face: UPLOADED })
    expect(card.custom_svg).not.toContain("data:")
  })
})

describe("the phone version", () => {
  const picture = `<image href="${PIXEL}" width="10" height="10"/>`
  const own = { custom_design: "own", custom_svg: MINE.replace("</svg>", `${picture}</svg>`) }
  const answer = '<svg viewBox="0 0 308 300"><image href="data:picture-1" width="10" height="10"/></svg>'
  const stored = `<svg viewBox="0 0 308 300"><image href="${PIXEL}" width="10" height="10"/></svg>`

  const start = async (initial: CustomOptions = own) => {
    const copied = vi.fn(async (_text: string) => {})
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: copied } })
    await open(initial, { phone: true })
    await press(button("Phone version"))
    return copied
  }

  it("is not offered for a design of the gallery, a narrow drawing or a card without phones", async () => {
    await open({}, { phone: true })
    expect(button("Phone version")).toBeUndefined()
    await act(async () => root.unmount())
    root = createRoot(page)
    await open({ custom_design: "own", custom_svg: '<svg viewBox="0 0 300 100"/>' }, { phone: true })
    expect(button("Phone version")).toBeUndefined()
    await act(async () => root.unmount())
    root = createRoot(page)
    await open(own)
    expect(button("Phone version")).toBeUndefined()
  })

  it("sends the drawing without its pictures and puts them back in the answer", async () => {
    const copied = await start()
    expect(page.textContent).toContain("On a phone, the drawing shows at this size.")
    await press(button("Copy the request"))
    const request = copied.mock.calls[0]![0]
    expect(request).toContain("narrower, for phones")
    expect(request).toContain("{{followers}}")
    expect(request).toContain('href="data:picture-1"')
    expect(request).not.toContain("base64")

    await type(answerField(), `\`\`\`svg\n${answer}\n\`\`\``)
    expect(card.custom_svg_narrow).toBe(stored)
    expect(card.custom_svg).toBe(own.custom_svg)
    expect(page.textContent).toContain("On a phone, this version shows.")
  })

  it("says the line of a broken answer and stores nothing", async () => {
    await start()
    await type(answerField(), '<svg viewBox="0 0 308 300">\n<g>\n</svg>')
    expect(said()).toContain("The drawing came with a mistake.")
    expect(said()).toContain("Line 2")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("is removed, and comes back with undo", async () => {
    await start({ ...own, custom_svg_narrow: stored })
    await press(button("Remove this version"))
    expect(card.custom_svg_narrow).toBeUndefined()
    expect(said()).toContain("The phone version is gone.")
    await press(button("Undo"))
    expect(card.custom_svg_narrow).toBe(stored)
    expect(button("Undo")).toBeUndefined()
  })

  it("goes out with another drawing of the person's, and undo brings it back", async () => {
    await start({ ...own, custom_svg_narrow: stored })
    await press(all("button[aria-controls]")[0]!)
    await type(answerField(), '<svg viewBox="0 0 415 200"></svg>')
    expect(card.custom_svg_narrow).toBeUndefined()
    await press(button("Undo"))
    expect(card.custom_svg_narrow).toBe(stored)
  })

  it("gets the settings written in it too on typing, and is left alone by leaving", async () => {
    vi.useFakeTimers()
    const narrow = MINE.replace("0 0 415 200", "0 0 308 300")
    const initial = { custom_design: "own", custom_svg: MINE, custom_svg_narrow: narrow }
    await open({ ...initial, custom_fields: { sky: "#abcdef" } }, { phone: true })
    await press(button("See the code"))
    await type(codeField(), codeField().value.replace("Hello", "Hi"))
    await wait()
    expect(card.custom_svg_narrow).toContain('{{$sky "Sky" = #abcdef}}')

    const typed = card
    await type(colorInput("Sky"), "#111111")
    await press(tile("City"))
    expect(card.custom_svg).toBe(typed.custom_svg)
    expect(card.custom_svg_narrow).toBe(typed.custom_svg_narrow)
  })

  it("keeps a broken answer through closing the block", async () => {
    await start()
    const broken = '<svg viewBox="0 0 308 300"><g></svg>'
    await type(answerField(), broken)
    await press(button("Close the phone version"))
    await press(button("Phone version"))
    expect(answerField().value).toBe(broken)
    expect(said()).toContain("The drawing came with a mistake.")
  })

  it("says when the settings of the drawing do not fit it, with the block closed too", async () => {
    const desktop = '<svg viewBox="0 0 415 100"><text>{{$many "Rows" = 5}}</text></svg>'
    const narrow =
      '<svg viewBox="0 0 308 100"><text>{{$many "Rows" = 5}}</text>{{#repeat $many}}{{#repeat $many}}<circle r="1"/>{{/repeat}}{{/repeat}}</svg>'
    await open({ custom_design: "own", custom_svg: desktop, custom_svg_narrow: narrow }, { phone: true })
    const rows = page.querySelector('input[inputmode], input[type="number"]')!
    await type(rows, "50")
    expect(card.custom_fields).toEqual({ many: 50 })
    expect(said()).toContain("With these settings, the phone version cannot be drawn.")
    expect(said()).toContain("repeats too much")
    await press(button("Phone version"))
    expect(page.textContent).not.toContain("On a phone, this version shows.")

    await type(rows, "6")
    expect(said()).not.toContain("the phone version cannot be drawn")
    expect(page.textContent).toContain("On a phone, this version shows.")
  })

  it("finds a broken answer again after the panel is left", async () => {
    await start()
    const broken = '<svg viewBox="0 0 308 300"><g></svg>'
    await type(answerField(), broken)
    await comeBack(own, { phone: true })
    await press(button("Phone version"))
    expect(answerField().value).toBe(broken)
    expect(said()).toContain("The drawing came with a mistake.")
  })

  it("tries the answer with the settings it will be drawn with", async () => {
    const desktop = '<svg viewBox="0 0 415 100"><text>{{$many "Rows" = 5}}</text></svg>'
    const narrow =
      '<svg viewBox="0 0 308 100"><text>{{$many "Rows" = 5}}</text>{{#repeat $many}}{{#repeat $many}}<circle r="1"/>{{/repeat}}{{/repeat}}</svg>'
    await start({ custom_design: "own", custom_svg: desktop, custom_fields: { many: 50 } })
    await type(answerField(), narrow)
    expect(said()).toContain("The drawing came with a mistake.")
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("what the card shows is changed while something else waits", () => {
  const WHOLE = '<svg viewBox="0 0 415 100"><rect width="40" height="40" fill="{{$tint "Tint" = #abc}}"/></svg>'
  const plain = [{ id: "gallery", name: "Gallery", picture: WHOLE, code: WHOLE }]

  it("keeps code with a mistake through a setting of a design", async () => {
    vi.useFakeTimers()
    await open({ custom_design: "own", custom_svg: MINE }, { designs: plain })
    await press(button("See the code"))
    await type(codeField(), "<svg>")
    await wait()
    await press(tile("Gallery"))
    await type(colorInput("Tint"), "#123456")
    await press(tile("Your drawing"))
    expect(codeField().value).toBe("<svg>")
  })

  const lateUpload = async () => {
    const { prepareImage } = await import("@/lib/utils/prepare-picture")
    let finish!: (data: string) => void
    vi.mocked(prepareImage).mockImplementationOnce(() => new Promise((done) => (finish = done)))
    await choosePicture()
    return () => act(async () => finish(UPLOADED))
  }

  it("puts a late upload of the person's drawing in its own settings", async () => {
    await open({ custom_design: "own", custom_svg: FACED }, faced())
    const finish = await lateUpload()
    await press(tile("Other"))
    await finish()
    expect(card).toMatchObject({ custom_design: "other", custom_own_fields: { face: UPLOADED } })
    expect(card.custom_fields).toEqual({})
    await press(tile("Your drawing"))
    expect(card.custom_fields).toEqual({ face: UPLOADED })
  })

  it("leaves a late upload out of a drawing that took its own's place, and undo has it", async () => {
    await open({ custom_design: "own", custom_svg: FACED }, faced())
    const finish = await lateUpload()
    await press(all("button[aria-controls]")[0]!)
    // The same name, for something else
    const other = FACED.replace('{{$face "Face" = @avatar}}', '{{$face "Face" = @color}}')
    await type(answerField(), other)
    await finish()
    expect(card).toMatchObject({ custom_design: "own", custom_svg: other })
    expect(card.custom_fields).toEqual({})
    await press(button("Undo"))
    expect(card).toMatchObject({ custom_design: "own", custom_svg: FACED, custom_fields: { face: UPLOADED } })
  })

  it("puts a late upload nowhere when undo brings back another drawing", async () => {
    await open({ custom_design: "own", custom_svg: FACED }, faced())
    const finish = await lateUpload()
    await press(all("button[aria-controls]")[0]!)
    // The same name, for something else, and then a drawing without it
    const other = FACED.replace('{{$face "Face" = @avatar}}', '{{$face "Face" = @color}}')
    await type(answerField(), other)
    await type(answerField(), MINE)
    await finish()
    expect(card).toMatchObject({ custom_design: "own", custom_svg: MINE })
    expect(card.custom_fields).toEqual({})
    await press(button("Undo"))
    expect(card).toMatchObject({ custom_design: "own", custom_svg: other })
    expect(card.custom_fields).toEqual({})
  })

  it("does not write a late upload over what was set in the drawing that took its own's place", async () => {
    await open({ custom_design: "own", custom_svg: FACED }, faced())
    const finish = await lateUpload()
    await press(all("button[aria-controls]")[0]!)
    // The same name, for a number
    const other = '<svg viewBox="0 0 415 200"><circle r="{{$face "Size" = 8}}"/></svg>'
    await type(answerField(), other)
    await type(page.querySelector('input[inputmode], input[type="number"]')!, "30")
    await press(tile("Other"))
    await finish()
    expect(card.custom_own_fields).toEqual({ face: 30 })
    await press(tile("Your drawing"))
    expect(card).toMatchObject({ custom_design: "own", custom_svg: other, custom_fields: { face: 30 } })
  })

  it("gives a late upload to an answer that has the same picture", async () => {
    await open({ custom_design: "own", custom_svg: FACED }, faced())
    const finish = await lateUpload()
    await press(all("button[aria-controls]")[0]!)
    await type(answerField(), FACED.replace('width="40"', 'width="50"'))
    await finish()
    expect(card.custom_fields).toEqual({ face: UPLOADED })
  })

  it("puts a late upload of a design in that design", async () => {
    await open({}, faced())
    const finish = await lateUpload()
    await press(tile("Other"))
    await finish()
    expect(card.custom_fields).toEqual({})
    await press(tile("Faced"))
    expect(card.custom_fields).toEqual({ face: UPLOADED })
  })
})

describe("the person's drawing and the card's colors and pictures", () => {
  const own = { custom_design: "own", custom_svg: FACED, custom_fields: { face: UPLOADED, tint: "#ff0000" } }

  it("keeps an uploaded picture through a saved card, with no field for it in the design", async () => {
    const gallery = '<svg viewBox="0 0 415 100"><rect width="40" height="40"/></svg>'
    const props = { ...faced(), designs: [{ id: "gallery", name: "Gallery", picture: gallery, code: gallery }] }
    await open(own, props)
    await press(tile("Gallery"))
    const saved = JSON.parse(JSON.stringify(card))
    await act(async () => root.unmount())
    root = createRoot(page)
    await act(async () => root.render(<Card initial={saved} props={props} />))
    await press(tile("Your drawing"))
    expect(card.custom_fields).toEqual(own.custom_fields)
  })

  it("follows what was chosen for the card while a design was shown", async () => {
    await open(own, faced())
    await press(tile("Other"))
    await type(colorInput("Back"), "#00ff00")
    await press(tile("Your drawing"))
    expect(card.custom_fields).toEqual({ face: UPLOADED, tint: "#00ff00" })
  })

  it("has them given to an AI's answer too, and only them, and undo brings all back", async () => {
    await open(own, faced())
    await type(colorInput("Paint"), "#111111")
    const before = card.custom_fields
    await press(all("button[aria-controls]")[0]!)
    await type(answerField(), FACED.replace('width="40"', 'width="50"'))
    expect(card.custom_fields).toEqual({ face: UPLOADED, tint: "#ff0000" })
    await press(button("Undo"))
    expect(card.custom_fields).toEqual(before)
  })

  it("forgets the settings kept apart when another drawing takes its place", async () => {
    await open(own, faced())
    await press(tile("Other"))
    const kept = card.custom_own_fields
    await press(all("button[aria-controls]")[0]!)
    await type(answerField(), '<svg viewBox="0 0 415 200"></svg>')
    expect(card.custom_own_fields).toBeUndefined()
    await press(button("Undo"))
    expect(card.custom_own_fields).toEqual(kept)
  })

  it("takes the focus to the start of a copy", async () => {
    await open({}, faced())
    await press(button("See the code"))
    const copy = button("Make a copy")
    copy.focus()
    await press(copy)
    expect(document.activeElement).toBe(codeField())
    expect(codeField().selectionStart).toBe(0)
    expect(codeField().selectionEnd).toBe(0)
  })
})
