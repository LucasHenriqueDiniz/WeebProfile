import type { Svg } from "../db/schema"

/**
 * How long a card can stay "generating" before it counts as cut off: the Worker was killed,
 * or the tab was closed, and nothing wrote how the generation ended. A real one takes seconds.
 *
 * Shared by the regenerate route and the cron, which release such a card, and by the pages,
 * which stop waiting for it.
 */
export const STUCK_GENERATION_MINUTES = 30

/** SQLite's own format, "2026-12-22 10:00:00": in UTC, but a browser reads it in its own zone. */
const WITHOUT_ZONE = /\d{2}:\d{2}:\d{2}(\.\d+)?$/

/** The moment, in ms, from which a card still "generating" since `updatedAt` was cut off. */
export function generationStuckAt(updatedAt: string): number {
  const started = Date.parse(WITHOUT_ZONE.test(updatedAt) ? `${updatedAt.replace(" ", "T")}Z` : updatedAt)
  return started + STUCK_GENERATION_MINUTES * 60 * 1000
}

/**
 * The card as the pages show it. A generation that was cut off never says it failed, so it
 * counts as failed, but only on the server's word: the card has to be read (`readAt`) past the
 * limit, as one kept from before may have finished since. An error saved with it is of an
 * older generation.
 */
export function asShown(svg: Svg, readAt: number | null): Svg {
  const cutOff = svg.status === "generating" && readAt !== null && readAt > generationStuckAt(svg.updatedAt)
  return cutOff ? { ...svg, status: "failed", lastError: null } : svg
}
