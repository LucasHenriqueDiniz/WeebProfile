/**
 * Whether a Clerk secret key answers, and belongs to the instance people sign in with.
 *
 * A key that is wrong, or of another instance, breaks nothing that shows until somebody signs in: the
 * browser gets its session and the API refuses it. A secret of Pages is also only read by the next
 * deploy, so this is how to see, from inside the site, that the one just set is right. Both sides
 * publish the instance's signing keys: Clerk's API for the secret key, and the instance itself.
 *
 * Its errors reach an unauthenticated caller (GET /api/health): fixed texts and a status, never what
 * a failed request says, which can quote the header it could not send.
 */

const CLERK_API = "https://api.clerk.com/v1/jwks"
/** One answer a minute per isolate: anybody can call the health check, and Clerk limits its API. */
const KEEP_MS = 60_000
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
  if (kept && now - kept.at < KEEP_MS) return kept.result
  const result = compareSigningKeys(secretKey, host)
  checked.set(id, { at: now, result })
  return result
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
