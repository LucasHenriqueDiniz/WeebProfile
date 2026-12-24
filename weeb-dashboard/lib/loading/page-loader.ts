import { create } from "zustand"

/**
 * When the screen between two pages comes in and when it goes: one clock for the whole site.
 *
 * While something is awaited the page before stays where it is. Only a wait longer than
 * `DELAY_MS` brings the loading screen in, and once in it stays long enough to be read as a
 * step and not as a blink. The times are the reason this is one place and not a component per page.
 */

/** A page that opens faster than this is just opened. */
export const DELAY_MS = 200
/** The same when nothing of the page before is left on screen: an empty page is worse than a wait. */
export const BARE_DELAY_MS = 90
/** How long it takes to come in over the page before. The same as in globals.css. */
export const ENTER_MS = 180
/** Once in, it stays at least this long. */
export const MIN_MS = 450
/** How long nothing has to be awaited for the page to be ready: the code, the texts and the data end one after the other. */
export const SETTLE_MS = 50
/** The way out, over the page that is already there. The same as in globals.css. */
export const LEAVE_MS = 260
/** From here on the wait is not normal, and the screen says so and offers a way out. */
export const SLOW_MS = 8000

export interface Wait {
  /** The page before is gone, so there is nothing to look at meanwhile. */
  bare?: boolean
  /** A card is being drawn, which takes seconds: Sora keeps company. */
  drawing?: boolean
}

type Phase =
  /** Nothing awaited. */
  | "idle"
  /** Awaiting, with the page before still on screen. */
  | "armed"
  | "shown"
  /** Fading out over the page that arrived. */
  | "leaving"

interface PageLoaderState {
  phase: Phase
  slow: boolean
  drawing: boolean
  /** The page before is gone, and its bars with it. */
  bare: boolean
}

const IDLE: PageLoaderState = { phase: "idle", slow: false, drawing: false, bare: false }

export const usePageLoader = create<PageLoaderState>()(() => IDLE)

const waits = new Set<Wait>()
let armedAt = 0
let shownAt = 0
/** When the page before is out of sight, or null while the screen is not in. */
let coveredAt: number | null = null
let comeIn: ReturnType<typeof setTimeout> | undefined
let goOut: ReturnType<typeof setTimeout> | undefined
let slow: ReturnType<typeof setTimeout> | undefined

function show() {
  clearTimeout(comeIn)
  if (waits.size === 0) return
  // Back in from the way out: it is the same wait, and its time goes on.
  if (usePageLoader.getState().phase === "armed") {
    shownAt = Date.now()
    slow = setTimeout(() => usePageLoader.setState({ slow: true }), SLOW_MS)
  }
  coveredAt ??= Date.now() + ENTER_MS
  usePageLoader.setState({ phase: "shown" })
}

function arm() {
  const bare = [...waits].some((wait) => wait.bare)
  clearTimeout(comeIn)
  comeIn = setTimeout(show, Math.max(0, armedAt + (bare ? BARE_DELAY_MS : DELAY_MS) - Date.now()))
}

function end() {
  clearTimeout(comeIn)
  clearTimeout(slow)
  coveredAt = null
  usePageLoader.setState(IDLE)
}

function settle() {
  if (usePageLoader.getState().phase === "armed") return end()
  goOut = setTimeout(
    () => {
      clearTimeout(slow)
      coveredAt = null
      usePageLoader.setState({ phase: "leaving", slow: false })
      goOut = setTimeout(end, LEAVE_MS)
    },
    Math.max(0, shownAt + MIN_MS - Date.now())
  )
}

/** Says that the page waits for something. The answer ends that wait. */
export function startWaiting(wait: Wait = {}): () => void {
  waits.add(wait)
  clearTimeout(goOut)
  if (wait.drawing) usePageLoader.setState({ drawing: true })
  if (wait.bare) usePageLoader.setState({ bare: true })
  const { phase } = usePageLoader.getState()
  if (phase === "idle") {
    armedAt = Date.now()
    usePageLoader.setState({ phase: "armed" })
  }
  if (phase === "idle" || phase === "armed") arm()
  else show()

  return () => {
    if (!waits.delete(wait) || waits.size > 0) return
    clearTimeout(goOut)
    goOut = setTimeout(settle, SETTLE_MS)
  }
}

/**
 * Runs `change` when it is not seen: at once with no screen in, and otherwise when the screen has
 * finished coming in. A page that changes under a screen still half clear is a flash.
 */
export function outOfSight(change: () => void) {
  const left = coveredAt === null ? 0 : coveredAt - Date.now()
  if (left > 0) setTimeout(change, left)
  else change()
}
