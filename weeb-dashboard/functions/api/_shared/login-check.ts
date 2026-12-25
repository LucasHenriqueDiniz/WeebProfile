/**
 * Whether a Clerk secret key answers, and belongs to the instance people sign in with.
 *
 * A key that is wrong, or of another instance, breaks nothing that shows until somebody signs in: the
 * browser gets its session and the API refuses it. A secret of Pages is also only read by the next
 * deploy, so this is how to see, from inside the site, that the one just set is right. Both sides
 * publish the instance's signing keys: Clerk's API for the secret key, and the instance itself.
 *
 * Anybody can ask (GET /api/health), so the answer is only "ok" or "error". The reason goes to the
 * live log, as a fixed text: what a failed request says can quote the header it could not send.
 */

const CLERK_API = "https://api.clerk.com/v1/jwks"
/** One answer a minute, per isolate and per data center: Clerk limits its API. */
const KEEP_SECONDS = 60
const TIMEOUT_MS = 5_000

const checked = new Map<string, { at: number; result: Promise<void> }>()

/** The address of the instance, which its publishable key carries in base64: `pk_test_<host$>`. */
export function instanceHost(publishableKey: string | undefined): string {
  const encoded = publishableKey?.match(/^pk_(?:test|live)_([\w+/=-]+)$/)?.[1]
  if (!encoded) throw new Error("publishable key missing")
  return atob(encoded).replace(/\$$/, "")
}

export function checkLoginKey(secretKey: string | undefined, host: string, now = Date.now()): Promise<void> {
  if (!secretKey) return Promise.reject(new Error("secret key missing"))
  const id = `${host} ${secretKey}`
  const kept = checked.get(id)
  if (kept && now - kept.at < KEEP_SECONDS * 1000) return kept.result
  const result = compareSigningKeys(secretKey, host)
  checked.set(id, { at: now, result })
  return result
}

export type LoginKeyState = "ok" | "error"

/** `ask` answers for the key kept under `name`; the site's origin is where Cloudflare's cache keeps it. */
export async function loginKeyState(
  name: string,
  origin: string,
  ask: () => Promise<void>
): Promise<{ status: LoginKeyState }> {
  const cache = typeof caches === "undefined" ? undefined : (caches as unknown as { default: Cache }).default
  const cacheKey = `${origin}/__login-check/${name}`
  const kept = await (await cache?.match(cacheKey).catch(() => undefined))?.text()
  if (kept === "ok" || kept === "error") return { status: kept }

  let status: LoginKeyState = "ok"
  try {
    await ask()
  } catch (error) {
    status = "error"
    console.error(`Login key check failed (${name}):`, error instanceof Error ? error.message : "unknown")
  }
  await cache
    ?.put(cacheKey, new Response(status, { headers: { "Cache-Control": `max-age=${KEEP_SECONDS}` } }))
    .catch(() => {})
  return { status }
}

async function compareSigningKeys(secretKey: string, host: string): Promise<void> {
  const [ofTheKey, ofTheInstance] = await Promise.all([
    signingKeys(CLERK_API, "the secret key", { Authorization: `Bearer ${secretKey}` }),
    signingKeys(`https://${host}/.well-known/jwks.json`, "the instance"),
  ])
  if (!ofTheKey.some((kid) => ofTheInstance.includes(kid))) throw new Error("the secret key is of another instance")
}

async function signingKeys(url: string, whose: string, headers?: Record<string, string>): Promise<string[]> {
  let response: Response
  try {
    response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch {
    throw new Error(`no answer from Clerk for ${whose}`)
  }
  if (!response.ok) throw new Error(`Clerk answered ${response.status} for ${whose}`)
  const body = (await response.json().catch(() => null)) as { keys?: { kid?: string }[] } | null
  return (body?.keys ?? []).flatMap(({ kid }) => (kid ? [kid] : []))
}
