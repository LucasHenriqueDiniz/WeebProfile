import type { User } from "@clerk/backend"
import { isClerkAPIResponseError } from "@clerk/backend/errors"
import type { CloudflareEnv } from "./auth"
import { clerkSecretKey, getClerkClient } from "./clerk"

/**
 * Until production had a Clerk instance of its own, its accounts lived in Clerk's test instance, and
 * the id they had there is what every row carries. In the new one everybody starts with another id.
 * So the first request of an account finds out who it was: the same GitHub or Google account, or the
 * same e-mail, verified on both sides. The cards, keys, templates and likes then change owner in one
 * transaction. The cards keep their id, and with it the address that is in the READMEs.
 *
 * account_moves records it, to undo (scripts/sql/undo-login-move.sql) and to delete the old login too.
 */

type Identity = Pick<User, "emailAddresses" | "externalAccounts">

/** What proves who somebody is: `oauth_github:<their id there>`, `email:<address>`. */
function proofsOf(user: Identity): string[] {
  const verified = (one: { verification: { status: string } | null }) => one.verification?.status === "verified"
  return [
    ...user.externalAccounts.filter(verified).map((account) => `${account.provider}:${account.providerUserId}`),
    ...user.emailAddresses.filter(verified).map((email) => `email:${email.emailAddress.toLowerCase()}`),
  ]
}

export function isSamePerson(one: Identity, other: Identity): boolean {
  const proofs = new Set(proofsOf(one))
  return proofsOf(other).some((proof) => proofs.has(proof))
}

export const usernameOf = (user: Pick<User, "username" | "externalAccounts">): string | null =>
  user.username || user.externalAccounts.find((one) => String(one.provider).includes("github"))?.username || null

/** Clerk's test instances hold 100 accounts, so one page has all of them. */
const EVERY_OLD_ACCOUNT = 500

/** Accounts this isolate has already seen with a profile, which is what a settled one has. */
const settled = new Set<string>()

/**
 * Throws when Clerk does not answer, and the request with it: going on would show the person an empty
 * panel, and give them a profile that says there is nothing left to bring.
 */
export async function bringOldAccount(env: CloudflareEnv, userId: string): Promise<void> {
  // No key of the test instance, once it is retired: nobody else comes from there.
  if (!env.CLERK_SECRET_KEY || settled.has(userId)) return

  const known = await env.DB.prepare("SELECT 1 FROM profiles WHERE user_id = ?").bind(userId).first()
  if (!known) {
    const user = await getClerkClient(clerkSecretKey(env))
      .users.getUser(userId)
      .catch((error: unknown) => {
        // The account was just deleted, and its last session is still good for some seconds.
        if (isClerkAPIResponseError(error) && error.status === 404) return null
        throw error
      })
    if (!user) return

    const { data } = await getClerkClient(env.CLERK_SECRET_KEY).users.getUserList({
      limit: EVERY_OLD_ACCOUNT,
      orderBy: "-last_sign_in_at",
    })
    const old = data.filter((one) => isSamePerson(user, one)).map((one) => one.id)
    await env.DB.batch(movesTo(env.DB, userId, usernameOf(user), old))
  }
  settled.add(userId)
}

/**
 * One transaction, and nothing in it depends on what was read before: the panel's first requests come
 * together, and all of them run this. With two old accounts of the same person, the one used last wins
 * where only one can stay (the profile, a key of the same plugin); the other's stays where it was.
 */
function movesTo(db: D1Database, userId: string, username: string | null, old: string[]): D1PreparedStatement[] {
  const now = new Date().toISOString()
  return [
    ...old.flatMap((oldId) => [
      db.prepare("UPDATE svgs SET user_id = ?1 WHERE user_id = ?2").bind(userId, oldId),
      db.prepare("UPDATE templates SET user_id = ?1 WHERE user_id = ?2").bind(userId, oldId),
      db.prepare("UPDATE OR IGNORE plugin_secrets SET user_id = ?1 WHERE user_id = ?2").bind(userId, oldId),
      db.prepare("UPDATE OR IGNORE template_likes SET user_id = ?1 WHERE user_id = ?2").bind(userId, oldId),
      db.prepare("UPDATE OR IGNORE profiles SET user_id = ?1 WHERE user_id = ?2").bind(userId, oldId),
      db.prepare("DELETE FROM generation_starts WHERE user_id = ?").bind(oldId),
      db
        .prepare("INSERT OR IGNORE INTO account_moves (old_user_id, new_user_id, moved_at) VALUES (?, ?, ?)")
        .bind(oldId, userId, now),
    ]),
    // Somebody new, or who had an account and never opened the panel.
    db
      .prepare(
        "INSERT OR IGNORE INTO profiles (id, user_id, username, is_active, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)"
      )
      .bind(crypto.randomUUID(), userId, username, now, now),
  ]
}
