import { loadLiveCards, type LiveCardData, type LiveCardId } from "./live-cards"
import type wallCards from "./wall-cards.json"

export type WallCardId = LiveCardId | keyof typeof wallCards
export type WallCards = Record<WallCardId, LiveCardData>

/**
 * Every plugin that can draw a card today, with the height its example has at 415px: the wall
 * holds its place before the examples arrive. In this order no two neighbours have the same
 * colour, and each column gets tall ones and short ones.
 */
export const WALL = {
  github: 298,
  listenbrainz: 276,
  duolingo: 136,
  myanimelist: 184,
  lyfta: 236,
  steam: 280,
  "16personalities": 220,
  wakatime: 298,
  github_repo: 183,
  chess: 144,
  leetcode: 182,
  lastfm: 276,
  codeforces: 146,
  wow_forever: 232,
  stackoverflow: 198,
  league_of_legends: 256,
  devto: 128,
  codewars: 124,
} as const satisfies Partial<Record<WallCardId, number>>
export type OnWall = keyof typeof WALL

/** The low ones: a phone has room for a strip of cards, not for a wall. */
export const isLow = (id: OnWall) => WALL[id] < 190

/** Around the card in its frame: the outline, the name of the plugin and the paper. */
export const FRAME = { width: 32, height: 62 }
export const GAP = 18

const heightAt = (id: OnWall, width: number) => (WALL[id] * (width - FRAME.width)) / 415 + FRAME.height

/** A card and its place in the ring: a long line has the same card twice. */
export interface Placed {
  id: OnWall
  key: string
}

export interface WallShape {
  /** One line from side to side, and not columns. */
  across: boolean
  /** How wide a card is, with its frame. */
  size: number
  /** The cards of each line. The first is the last that landed. */
  lines: Placed[][]
}

/**
 * How many lines of cards fill a wall this big. Each line is a ring: the card that comes in is the
 * one that is out of sight at its other end, so a line has to be longer than what is seen of it by
 * at least one card.
 */
export function wallShape(width: number, height: number, across: boolean): WallShape {
  const all = Object.keys(WALL) as OnWall[]
  const size = across ? 216 : Math.round(Math.min(380, Math.max(300, width / 2.6)))
  const count = across ? 1 : Math.max(1, Math.ceil(width / (size + GAP)))
  const room = across ? width : height
  const length = (id: OnWall) => (across ? size : heightAt(id, size)) + GAP

  const lines = Array.from({ length: count }, (_, line) => {
    const ring = across ? all.filter(isLow) : all.filter((_id, index) => index % count === line)
    const longest = Math.max(...ring.map(length))
    const total = ring.reduce((sum, id) => sum + length(id), 0)
    const times = Math.ceil((room + longest) / total)
    return Array.from({ length: times }, (_, time) => ring.map((id) => ({ id, key: `${id}-${time}` }))).flat()
  })
  return { across, size, lines }
}

/** How many cards have landed on a line when the wall has moved `turn` times, a line at a time. */
export const landed = (turn: number, line: number, count: number) => Math.floor((turn + count - 1 - line) / count)

/** The line after that many landings: what was last is first. */
export function turned<T>(ring: readonly T[], times: number): T[] {
  const cut = ring.length - (times % ring.length)
  return [...ring.slice(cut), ...ring.slice(0, cut)]
}

export async function loadWallCards(): Promise<WallCards> {
  const [hero, { default: more }] = await Promise.all([loadLiveCards(), import("./wall-cards.json")])
  return { ...hero, ...more }
}
