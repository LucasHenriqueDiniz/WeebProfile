import { verifyToken } from "@clerk/backend"
import { TokenVerificationErrorReason } from "@clerk/backend/errors"
import { decodeJwt } from "@clerk/backend/jwt"
import { SITE_ORIGIN } from "../../../lib/site"
import { clerkSecretKey, getClerkClient, hasOwnLogin } from "./clerk"
import { attachError } from "./error-log"
import { bringOldAccount } from "./old-account"

export { clerkSecretKey, getClerkClient }

export interface CloudflareEnv {
  DB: D1Database
  SVGS_BUCKET: R2Bucket
  /** Of the test instance: the login of previews and local dev, and where production's accounts were until it had its own. */
  CLERK_SECRET_KEY: string
  /** Of production's own instance. Only there. */
  CLERK_LIVE_SECRET_KEY?: string
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: string
  R2_PUBLIC_URL: string
  // Service binding to the svg-generator Worker. Preferred over SVG_GENERATOR_URL:
  // it keeps the call off the public internet so the generator can drop its
  // workers.dev route entirely. The URL stays for local dev and as a fallback.
  SVG_GENERATOR?: Fetcher
  SVG_GENERATOR_URL?: string
  CRON_SECRET?: string
  // Required in every deployed environment: both the write path (profile) and the
  // generator's read path now refuse to run without it, rather than falling back
  // to plain text. Kept as a plain string so a missing binding is a type error at
  // the call site instead of an optional nobody checks.
  SECRETS_ENCRYPTION_KEY: string
  /** Only in previews, while they sign in with production's Clerk (wrangler.toml, [env.preview.vars]). */
  KEEP_LOGIN_ON_DELETE?: string
}

/**
 * Reasons Clerk gives for a signed-out request that are our failure, not the
 * caller's: it could not load the keys to check the token with, or it rejected our
 * secret key. Clerk returns these as an ordinary signed-out state, so reading only
 * the user id turned a Clerk outage or a wrong CLERK_SECRET_KEY into a 401 for every
 * signed-in user, with nothing in error_log.
 *
 * "unexpected-error" is Clerk's AuthErrorReason.UnexpectedError, which it does not
 * export. A network failure while fetching the JWKS comes back as that.
 */
const SERVER_SIDE_REASONS = new Set<string>([
  TokenVerificationErrorReason.InvalidSecretKey,
  TokenVerificationErrorReason.LocalJWKMissing,
  TokenVerificationErrorReason.RemoteJWKFailedToLoad,
  TokenVerificationErrorReason.RemoteJWKInvalid,
  TokenVerificationErrorReason.RemoteJWKMissing,
  TokenVerificationErrorReason.JWKFailedToResolve,
  "unexpected-error",
])

export class AuthUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "AuthUnavailableError"
  }
}

/**
 * The Clerk user id behind the request, or null when the caller is not signed in.
 *
 * Throws when it cannot tell (Clerk unreachable, keys missing or wrong), so the
 * route's catch answers 500 and error_log records it. Returning null there tells a
 * signed-in user they are logged out and leaves no trace of why.
 *
 * What the person had before production's own login is theirs again by the time this answers
 * (see old-account.ts), so no route has to know about it.
 */
export async function getAuthUserId(request: Request, env: CloudflareEnv): Promise<string | null> {
  // Nothing for Clerk to verify, so it could only answer "signed out". Asking anyway
  // made public routes (the template gallery reads the user only for "liked") depend on
  // Clerk's configuration: with no CLERK_SECRET_KEY, as in the Pages preview
  // environment, every anonymous request answered 500.
  if (!carriesClerkSession(request)) return null

  // A token that does not even decode is the caller's problem, but Clerk reports it
  // as "unexpected-error", the same reason as a network failure. Settle it here,
  // before that reason becomes ambiguous.
  const headerToken = tokenInAuthorizationHeader(request)
  if (headerToken !== undefined && !decodes(headerToken)) return null

  const secretKey = clerkSecretKey(env)
  let state: Awaited<ReturnType<ReturnType<typeof getClerkClient>["authenticateRequest"]>>
  try {
    state = await getClerkClient(secretKey).authenticateRequest(request, {
      publishableKey: env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
      // A session of production's own instance counts only when it was made on the site.
      ...(hasOwnLogin(env) && { authorizedParties: [SITE_ORIGIN] }),
    })
  } catch (error) {
    // Clerk decodes the session cookie outside its own error handling, so a cookie
    // that is not a JWT throws a SyntaxError from here. Anything else, like a missing
    // secret or publishable key, is a broken deploy and must not read as a 401.
    if (error instanceof SyntaxError) return null
    throw error
  }

  if (state.reason && SERVER_SIDE_REASONS.has(state.reason)) {
    const detail = state.message
      ? ` (${state.message})`
      : state.reason === "unexpected-error"
        ? await whatClerkHid(request, secretKey)
        : ""
    throw new AuthUnavailableError(`Clerk could not verify the session: ${state.reason}${detail}`)
  }
  const userId = state.toAuth()?.userId ?? null
  if (userId && hasOwnLogin(env)) await bringOldAccount(env, userId)
  return userId
}

/**
 * Clerk turns any error that is not a TokenVerificationError into "unexpected-error"
 * and drops it, so error_log read the same for a network failure, a JWKS that is not
 * JSON or a runtime TypeError. On 16/11/2026 the first signed-in request on a preview
 * deploy failed like that with nothing else to go on. Verifying the same token again,
 * outside authenticateRequest, throws the original error; its name and message go in
 * the log, with keys and tokens taken out.
 */
async function whatClerkHid(request: Request, secretKey: string): Promise<string> {
  const token = tokenInAuthorizationHeader(request) ?? sessionCookie(request)
  if (!token) return ""
  try {
    await verifyToken(token, { secretKey })
    return " (the same token verified when tried again)"
  } catch (error) {
    const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    return ` (${redactCredentials(text)})`
  }
}

function sessionCookie(request: Request): string | undefined {
  for (const cookie of (request.headers.get("Cookie") ?? "").split(";")) {
    const [name, ...value] = cookie.trim().split("=")
    if (name && /^__session(_|$)/.test(name)) return value.join("=")
  }
  return undefined
}

function redactCredentials(text: string): string {
  return text
    .replace(/\b(sk|pk)_(test|live)_[A-Za-z0-9]+/g, "$1_$2_[redacted]")
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[jwt]")
}

/**
 * Whether the request carries anything Clerk can resolve to a user: an Authorization
 * header, its session cookie (`__session`, or `__session_<suffix>` when cookies are
 * suffixed), or a handshake (`__clerk_handshake` / `__clerk_handshake_nonce`, as a
 * cookie or a query parameter). The dev-browser cookie `__clerk_db_jwt` is not one: a
 * development instance sets it for every visitor, signed in or not.
 */
function carriesClerkSession(request: Request): boolean {
  if (request.headers.has("Authorization")) return true

  const { searchParams } = new URL(request.url)
  if (searchParams.has("__clerk_handshake") || searchParams.has("__clerk_handshake_nonce")) return true

  const cookieNames = (request.headers.get("Cookie") ?? "").split(";").map((cookie) => cookie.split("=")[0]!.trim())
  return cookieNames.some((name) => /^__session(_|$)/.test(name) || /^__clerk_handshake(_nonce)?$/.test(name))
}

/** The token Clerk picks out of the Authorization header (its parseAuthorizationHeader). */
function tokenInAuthorizationHeader(request: Request): string | undefined {
  const header = request.headers.get("Authorization")
  if (!header) return undefined
  const [scheme, token] = header.split(" ", 2)
  if (!token) return scheme
  return scheme === "Bearer" ? token : undefined
}

// The public decodeJwt throws on anything that is not a JWT: wrong number of parts, bad
// base64, or JSON that does not parse.
function decodes(token: string): boolean {
  try {
    decodeJwt(token)
    return true
  } catch {
    return false
  }
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 })
}

export function badRequest(message: string) {
  return Response.json({ error: message }, { status: 400 })
}

export function notFound(resource = "Resource") {
  return Response.json({ error: `${resource} not found` }, { status: 404 })
}

export function serverError(error?: unknown) {
  console.error("Server error:", error)
  // The middleware reads the error back off the response and records it in
  // error_log; see _shared/error-log.ts.
  return attachError(Response.json({ error: "Internal server error" }, { status: 500 }), error)
}
