import { and, eq, inArray, sql } from "drizzle-orm"
import { svgs } from "../../../lib/db/schema"
import type { getDb } from "./db"
import { ESSENTIAL_CONFIG_ALIASES } from "./essential-config-aliases"
import { listedConfig } from "./listed-config"

/**
 * Makes the user's failed cards that read a key of these plugins due in the next nightly run.
 * For when the key changes: each failure had pushed them further away, up to a week (see
 * regeneration-schedule.ts), and the new key may be all they lacked.
 *
 * The count starts over too: the failures were the old key's, and a card that fails now for
 * something else waits one night, not seven.
 */
export async function retryFailedCards(
  db: ReturnType<typeof getDb>,
  userId: string,
  plugins: Iterable<string>
): Promise<void> {
  const changed = new Set(plugins)
  const readsChangedKey = ([plugin, config]: [string, unknown]) =>
    (config as { enabled?: unknown } | null)?.enabled === true &&
    (changed.has(plugin) || changed.has(ESSENTIAL_CONFIG_ALIASES[plugin] ?? ""))

  // The ones being generated too: they may have started with the old key. One that works sets
  // its own date after this.
  const waiting = and(eq(svgs.userId, userId), inArray(svgs.status, ["failed", "generating"]))
  const cards = await db
    .select({ id: svgs.id, pluginsConfig: listedConfig(svgs.pluginsConfig) })
    .from(svgs)
    .where(waiting)
  const ids = cards
    .filter((card) => Object.entries(card.pluginsConfig ?? {}).some(readsChangedKey))
    .map((card) => card.id)
  if (ids.length === 0) return

  await db
    .update(svgs)
    .set({
      nextRegenerationAt: new Date().toISOString(),
      failCount: 0,
      // Kept: it says when a generation started (lib/utils/stuck-generation.ts).
      updatedAt: sql`${svgs.updatedAt}`,
    })
    .where(and(waiting, inArray(svgs.id, ids)))
}
