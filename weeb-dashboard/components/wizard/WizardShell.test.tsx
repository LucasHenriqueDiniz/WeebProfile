import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { Scroll } from "./WizardShell"

// `sr-only` takes an element out of the flow: with no positioned ancestor it is placed on the
// document, past the end of the editor, and the whole page gets a second scroll.
it("holds the texts only a screen reader finds inside the page that scrolls", () => {
  const page = renderToStaticMarkup(
    <Scroll>
      <p className="sr-only">Saved</p>
    </Scroll>
  )
  expect(page).toMatch(/^<div class="(?=[^"]*\boverflow-y-auto\b)[^"]*\brelative\b/)
})
