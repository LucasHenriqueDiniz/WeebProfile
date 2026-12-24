import i18n from "@/i18n/setup"
import { fetchPublicTemplate, fetchPublicTemplates } from "@/lib/templates/public-templates"
import { useSvgStore } from "@/stores/svg-store"

/**
 * What each page needs before it can be drawn whole, asked for while the page before is still on
 * screen. The pages keep asking for themselves, which covers whatever fails here: with the answer
 * already kept, they just do not have to wait for it.
 */

let signedIn: boolean | undefined
let answered: (signedIn: boolean) => void
const answer = new Promise<boolean>((resolve) => (answered = resolve))

/** Told by AuthSignal, the one place outside a page that knows who is there. */
export function setSignedIn(value: boolean) {
  signedIn = value
  answered(value)
}

const whoIsThere = async () => signedIn ?? answer

/** The texts of the site: without them a page is drawn with their names. */
export function textsReady(): Promise<void> {
  const ready = () => i18n.isInitialized && i18n.hasResourceBundle(i18n.resolvedLanguage ?? "en", "translation")
  if (ready()) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const check = () => {
      if (!i18n.isInitialized) return
      i18n.off("initialized", check)
      if (ready()) resolve()
      else reject(new Error("The texts of the site did not load"))
    }
    i18n.on("initialized", check)
    check()
  })
}

export const publicPage = () => textsReady()

/** The page has its own words for a list or a template that did not come. */
const noMatter = () => undefined

export async function templatesPage() {
  await Promise.all([textsReady(), fetchPublicTemplates().catch(noMatter)])
}

export async function templatePage(id: string) {
  await Promise.all([textsReady(), fetchPublicTemplate(id).catch(noMatter)])
}

export async function signedInPage() {
  await Promise.all([textsReady(), whoIsThere()])
}

export async function cardListPage() {
  const [, someone] = await Promise.all([textsReady(), whoIsThere()])
  if (someone) await useSvgStore.getState().fetchSvgs()
}

/** A card read on the way to its page, so that the page does not ask for it again. */
let onTheWay: { id: string; at: number } | null = null
const STILL_NEW_MS = 5000

export async function cardPage(id: string) {
  const [, someone] = await Promise.all([textsReady(), whoIsThere()])
  const { getSvgSync, getSvg } = useSvgStore.getState()
  // One that is kept is shown at once, and its page reads it again.
  if (!someone || getSvgSync(id)) return
  if (await getSvg(id)) onTheWay = { id, at: Date.now() }
}

export const readOnTheWay = (id: string): boolean => onTheWay?.id === id && Date.now() - onTheWay.at < STILL_NEW_MS
