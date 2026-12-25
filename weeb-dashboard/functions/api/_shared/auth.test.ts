import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { SITE_ORIGIN } from "../../../lib/site"
import type { CloudflareEnv } from "./auth"

/**
 * These run the real @clerk/backend. The bug was in how its answers were read, so a
 * mocked Clerk would only test our reading of a mock. The one thing faked is the
 * network: the JWKS endpoint, serving a key generated here.
 */

const PUBLISHABLE_KEY = "pk_test_" + btoa("example.clerk.accounts.dev$")
const env = { CLERK_SECRET_KEY: "sk_test_fake", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: PUBLISHABLE_KEY } as CloudflareEnv

let jwks: () => Response = () => Response.json({ keys: [] })
const fetched: string[] = []
let getAuthUserId: typeof import("./auth").getAuthUserId

beforeAll(async () => {
  // @clerk/backend binds fetch when it loads (fetch.bind(globalThis)), so the stub has
  // to be in place before the import -- which is why this is not a top-level import.
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input)
    fetched.push(url)
    if (new URL(url).pathname === "/v1/jwks") return jwks()
    throw new Error(`unexpected fetch in auth tests: ${url}`)
  })
  ;({ getAuthUserId } = await import("./auth"))
})

afterEach(() => {
  vi.restoreAllMocks()
  fetched.length = 0
})

interface SigningKey {
  kid: string
  privateKey: CryptoKey
  jwk: JsonWebKey & { kid: string }
}

async function signingKey(kid: string): Promise<SigningKey> {
  const pair = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"]
  )) as CryptoKeyPair
  const jwk = {
    ...((await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey),
    kid,
    alg: "RS256",
    use: "sig",
  }
  return { kid, privateKey: pair.privateKey, jwk }
}

function base64url(bytes: Uint8Array): string {
  let binary = ""
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)))
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

const encodeJson = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)))

async function sessionToken(key: SigningKey, claims: Record<string, unknown> = {}): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = encodeJson({ alg: "RS256", typ: "JWT", kid: key.kid })
  const payload = encodeJson({
    sub: "user_123",
    sid: "sess_123",
    iss: "https://example.clerk.accounts.dev",
    iat: now - 10,
    nbf: now - 10,
    exp: now + 60,
    ...claims,
  })
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key.privateKey,
    new TextEncoder().encode(`${header}.${payload}`)
  )
  return `${header}.${payload}.${base64url(new Uint8Array(signature))}`
}

const request = (headers: Record<string, string> = {}) => new Request("https://weebprofile.test/api/svgs", { headers })
const bearer = (token: string) => request({ Authorization: `Bearer ${token}` })

describe("getAuthUserId: the caller is not signed in, so null and the route answers 401", () => {
  it("returns the user id for a valid session token", async () => {
    const key = await signingKey("kid-valid")
    jwks = () => Response.json({ keys: [key.jwk] })

    expect(await getAuthUserId(bearer(await sessionToken(key)), env)).toBe("user_123")
  })

  it("returns null with no credentials at all", async () => {
    expect(await getAuthUserId(request(), env)).toBeNull()
  })

  it("returns null for an expired token", async () => {
    const key = await signingKey("kid-expired")
    jwks = () => Response.json({ keys: [key.jwk] })
    const past = Math.floor(Date.now() / 1000) - 3600

    expect(
      await getAuthUserId(bearer(await sessionToken(key, { iat: past, nbf: past, exp: past + 60 })), env)
    ).toBeNull()
  })

  it("returns null for a token signed by someone else's key under a known kid", async () => {
    const ours = await signingKey("kid-forged")
    const theirs = await signingKey("kid-forged")
    jwks = () => Response.json({ keys: [ours.jwk] })

    expect(await getAuthUserId(bearer(await sessionToken(theirs)), env)).toBeNull()
  })

  it("returns null for a token whose kid is not in our JWKS", async () => {
    const ours = await signingKey("kid-ours")
    const stranger = await signingKey("kid-from-another-instance")
    jwks = () => Response.json({ keys: [ours.jwk] })

    expect(await getAuthUserId(bearer(await sessionToken(stranger)), env)).toBeNull()
  })

  // The two below must not become 500s: anyone can send them, and each 500 is a row
  // in error_log. Clerk reports the first as "unexpected-error" -- the same reason
  // as a network failure -- and throws a SyntaxError on the second.
  it.each(["x.y.z", "not-a-jwt", "e30.e30.%%%"])(
    "returns null for a bearer token that does not decode: %s",
    async (token) => {
      expect(await getAuthUserId(bearer(token), env)).toBeNull()
    }
  )

  it("returns null for a session cookie that does not decode", async () => {
    const cookie = `__client_uat=${Math.floor(Date.now() / 1000) - 60}; __session=x.y.z`

    expect(await getAuthUserId(request({ Cookie: cookie }), env)).toBeNull()
  })
})

describe("getAuthUserId: we cannot tell, so it throws and the route answers 500", () => {
  // Clerk retries the JWKS fetch five times with backoff, 2-4 s in all. Skip the wait.
  const skipRetryWait = () =>
    vi.spyOn(globalThis, "setTimeout").mockImplementation(((callback: () => void) => {
      callback()
      return 0
    }) as unknown as typeof setTimeout)

  it("throws when the JWKS endpoint fails", async () => {
    skipRetryWait()
    const key = await signingKey("kid-jwks-500")
    jwks = () => Response.json({ errors: [] }, { status: 500 })

    await expect(getAuthUserId(bearer(await sessionToken(key)), env)).rejects.toThrow(/jwk-remote-failed-to-load/)
  })

  it("throws when Clerk cannot be reached", async () => {
    skipRetryWait()
    const key = await signingKey("kid-network-down")
    jwks = () => {
      throw new TypeError("fetch failed")
    }

    await expect(getAuthUserId(bearer(await sessionToken(key)), env)).rejects.toThrow(
      /unexpected-error \(TypeError: fetch failed\)/
    )
  })

  // Clerk reports a JWKS body that is not JSON as "unexpected-error" too. The message
  // has to tell it apart from a network failure, and leave the secret key out.
  it("says what Clerk hid behind unexpected-error, without the secret key", async () => {
    skipRetryWait()
    const key = await signingKey("kid-jwks-html")
    jwks = () => new Response("<html>bad gateway</html>", { status: 502, headers: { "Content-Type": "text/html" } })

    const error = await getAuthUserId(bearer(await sessionToken(key)), env).catch((e: Error) => e)
    expect(String(error)).toMatch(/unexpected-error \(SyntaxError: /)
    expect(String(error)).not.toContain(env.CLERK_SECRET_KEY)
  })

  it("throws when Clerk rejects our secret key", async () => {
    skipRetryWait()
    const key = await signingKey("kid-bad-secret")
    jwks = () =>
      Response.json(
        { errors: [{ code: "clerk_key_invalid", message: "The provided Clerk Secret Key is invalid." }] },
        { status: 401 }
      )

    await expect(getAuthUserId(bearer(await sessionToken(key)), env)).rejects.toThrow(/secret-key-invalid/)
  })

  it("throws when CLERK_SECRET_KEY is not set", async () => {
    const key = await signingKey("kid-no-secret")

    await expect(getAuthUserId(bearer(await sessionToken(key)), { ...env, CLERK_SECRET_KEY: "" })).rejects.toThrow(
      /Missing Clerk Secret Key/
    )
  })

  it("throws when the publishable key is not set", async () => {
    const key = await signingKey("kid-no-publishable")

    await expect(
      getAuthUserId(bearer(await sessionToken(key)), { ...env, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "" })
    ).rejects.toThrow()
  })

  // A session cookie or a handshake is a credential too: Clerk must look at it, so
  // broken configuration still surfaces for a signed-in browser.
  it.each([
    ["a session cookie", (token: string) => request({ Cookie: `__client_uat=1700000000; __session=${token}` })],
    ["a suffixed session cookie", (token: string) => request({ Cookie: `__session_AbCd1234=${token}` })],
    ["a handshake", () => new Request("https://weebprofile.test/api/svgs?__clerk_handshake=abc")],
  ])("still throws for %s when CLERK_SECRET_KEY is not set", async (_, make) => {
    const key = await signingKey("kid-cookie-no-secret")

    await expect(getAuthUserId(make(await sessionToken(key)), { ...env, CLERK_SECRET_KEY: "" })).rejects.toThrow(
      /Missing Clerk Secret Key/
    )
  })
})

describe("getAuthUserId: a request with no session never reaches Clerk", () => {
  // Public routes read the user only to mark "liked". Without a credential there is
  // nothing to verify, so Clerk's configuration must not matter: the Pages preview
  // environment has no CLERK_SECRET_KEY, and the template gallery answered 500 there.
  const unconfigured = { ...env, CLERK_SECRET_KEY: "", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "" } as CloudflareEnv

  it.each([
    ["no cookies at all", {}],
    // What a development instance (pk_test) sets for every visitor, signed in or not.
    ["only the dev-browser and client_uat cookies", { Cookie: "__clerk_db_jwt=dvb_x; __client_uat=0" }],
    ["unrelated cookies", { Cookie: "theme=dark; _ga=GA1.2.3" }],
  ])("returns null with %s, even with Clerk unconfigured", async (_, headers) => {
    expect(await getAuthUserId(request(headers as Record<string, string>), unconfigured)).toBeNull()
    expect(fetched).toEqual([])
  })
})

describe("getAuthUserId: with production's own login", () => {
  const known = { prepare: () => ({ bind: () => ({ first: async () => ({ 1: 1 }) }) }) }
  const live = {
    CLERK_SECRET_KEY: "sk_test_fake",
    CLERK_LIVE_SECRET_KEY: "sk_live_fake",
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_live_" + btoa("clerk.weebprofile.test$"),
    DB: known,
  } as unknown as CloudflareEnv
  const claims = { iss: "https://clerk.weebprofile.test", azp: SITE_ORIGIN }

  it("takes a session of the site, and of no other address under the same domain", async () => {
    const key = await signingKey("kid-live")
    jwks = () => Response.json({ keys: [key.jwk] })

    expect(await getAuthUserId(bearer(await sessionToken(key, claims)), live)).toBe("user_123")
    const elsewhere = { ...claims, azp: "https://other.lucashdo.com" }
    expect(await getAuthUserId(bearer(await sessionToken(key, elsewhere)), live)).toBeNull()
  })

  // From 24 December 2026 until the switch, the new address signed people in with the test instance.
  it("treats who still has the cookies or the token of the old login as signed out", async () => {
    const [own, old] = [await signingKey("kid-live-3"), await signingKey("kid-test")]
    jwks = () => Response.json({ keys: [own.jwk] })
    const token = await sessionToken(old, { iss: "https://example.clerk.accounts.dev", azp: SITE_ORIGIN })
    const cookies = ["__session", "__session_OldOne"].map((name) => `${name}=${token}`)
    const left = [...cookies, "__client_uat=1766600000", "__client_uat_OldOne=1766600000", "__clerk_db_jwt=dvb_x"]

    expect(await getAuthUserId(request({ Cookie: left.join("; ") }), live)).toBeNull()
    expect(await getAuthUserId(bearer(token), live)).toBeNull()
    // And the way back: a session of production's own login, on the version of before.
    // Its key is another one: Clerk's cache, which is per process, already has the one above.
    const unseen = await signingKey("kid-live-4")
    jwks = () => Response.json({ keys: [old.jwk] })
    expect(await getAuthUserId(bearer(await sessionToken(unseen, claims)), env)).toBeNull()
  })

  it("says that the key is missing instead of falling back to the other instance", async () => {
    const key = await signingKey("kid-live-2")
    const token = await sessionToken(key, claims)
    await expect(getAuthUserId(bearer(token), { ...live, CLERK_LIVE_SECRET_KEY: undefined })).rejects.toThrow(
      "CLERK_LIVE_SECRET_KEY is not configured"
    )
    // Who is not signed in does not need it.
    expect(await getAuthUserId(request(), { ...live, CLERK_LIVE_SECRET_KEY: undefined })).toBeNull()
  })
})
