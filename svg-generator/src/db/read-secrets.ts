import { hashUserId, log } from "../utils/log.js"
import { json } from "../utils/response.js"
import type { Env } from "../worker.js"
import { type EssentialConfigs, getUserEssentialConfigs, SecretsUnreadableError } from "./essential-configs.js"

export type ReadSecrets = { ok: true; configs: EssentialConfigs } | { ok: false; response: Response }

/** The user's plugin_secrets, or what to answer when they cannot be read. */
export async function readUserSecrets(env: Env, userId: string): Promise<ReadSecrets> {
  // The hash, never the id: this used to log the Clerk user id verbatim on every
  // authenticated generation. It is stable and joins straight into plugin_secrets.
  const user = await hashUserId(userId)
  try {
    const configs = await getUserEssentialConfigs(env.DB, userId, env.SECRETS_ENCRYPTION_KEY)
    log.info("secrets.loaded", { user, plugins: Object.keys(configs) })
    return { ok: true, configs }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    log.error("secrets.unavailable", { user, reason })
    // Neither case may read as "no secrets": the plugins would then report them as
    // missing when they could not be checked at all.
    const unreadable = error instanceof SecretsUnreadableError
    const message = unreadable ? "Generator couldn't decrypt the user's secrets" : "Generator couldn't access D1"
    return {
      ok: false,
      response: json(
        {
          error: unreadable ? message : "DATABASE_UNREACHABLE",
          code: unreadable ? "SECRETS_UNREADABLE" : "D1_UNREACHABLE",
          message: `${message}.`,
          details: reason,
        },
        503
      ),
    }
  }
}
