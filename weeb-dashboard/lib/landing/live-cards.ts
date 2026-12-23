import type cards from "./live-cards.json"

/** A plugin's example as markup, so that the hero can move the pieces of it. */
export interface LiveCardData {
  width: number
  height: number
  css: string
  html: string
}
export type LiveCardId = keyof typeof cards
export type LiveCards = Record<LiveCardId, LiveCardData>

/** The plugins the hero plays with, in the order of its stickers. scripts/build-live-cards.mjs makes them. */
export const LIVE_CARDS: LiveCardId[] = [
  "github",
  "listenbrainz",
  "duolingo",
  "myanimelist",
  "steam",
  "chess",
  "codeforces",
  "codewars",
  "devto",
]

/** 90 KB of cards and 43 of their font: asked for once the page has its words and its buttons. */
export async function loadLiveCards(): Promise<LiveCards> {
  const [{ default: cards }] = await Promise.all([
    import("./live-cards.json"),
    ...[400, 500, 600, 700].map((weight) => document.fonts?.load(`${weight} 16px Poppins`)),
  ])
  return cards
}

/** Cards of about 280 px and of about 150: a README's column takes one of each. */
export const isTall = (id: LiveCardId) => id === "github" || id === "listenbrainz" || id === "steam"
