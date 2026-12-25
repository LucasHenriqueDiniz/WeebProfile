import { createClerkClient } from "@clerk/backend"
import type { CloudflareEnv } from "./auth"

// Cache the Clerk client at module scope so its JWKS cache survives across
// requests on the same warm Worker isolate, instead of every request paying
// a network round-trip to Clerk to re-fetch signing keys.
const cachedClerk = new Map<string, ReturnType<typeof createClerkClient>>()

export function getClerkClient(secretKey: string) {
  let clerk = cachedClerk.get(secretKey)
  if (!clerk) cachedClerk.set(secretKey, (clerk = createClerkClient({ secretKey })))
  return clerk
}

/** Whether people sign in with production's own Clerk instance: its publishable key says so. */
export const hasOwnLogin = (env: CloudflareEnv) => !!env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_live_")

/**
 * The secret key of the instance people sign in with. Two names, so that the one of production can
 * be set days before and taken back by a revert alone: the publishable key in wrangler.toml decides.
 */
export function clerkSecretKey(env: CloudflareEnv): string {
  if (!hasOwnLogin(env)) return env.CLERK_SECRET_KEY
  if (!env.CLERK_LIVE_SECRET_KEY) throw new Error("CLERK_LIVE_SECRET_KEY is not configured")
  return env.CLERK_LIVE_SECRET_KEY
}
