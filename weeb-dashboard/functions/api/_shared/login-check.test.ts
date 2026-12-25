import { afterEach, describe, expect, it, vi } from "vitest"
import { checkLoginKey, instanceHost, loginKeyState } from "./login-check"

const HOST = "clerk.site.test"
const jwks = (...kids: string[]) => Response.json({ keys: kids.map((kid) => ({ kid })) })

/** Clerk: its API answers for the secret key, the host for the instance. */
function clerk(ofTheKey: () => Response | Promise<Response>, ofTheInstance = () => jwks("ins_1", "ins_1:jwk")) {
  const calls = vi.fn(async (url: string, _init?: RequestInit) =>
    url.startsWith("https://api.clerk.com/") ? ofTheKey() : ofTheInstance()
  )
  vi.stubGlobal("fetch", calls)
  return calls
}
afterEach(() => vi.unstubAllGlobals())

describe("checkLoginKey", () => {
  it("accepts a key of the instance people sign in with", async () => {
    const calls = clerk(() => jwks("ins_1"))
    await expect(checkLoginKey("sk_right", HOST)).resolves.toBeUndefined()
    expect(calls.mock.calls.map(([url]) => url)).toEqual([
      "https://api.clerk.com/v1/jwks",
      `https://${HOST}/.well-known/jwks.json`,
    ])
    // The key goes to Clerk's API and nowhere else.
    expect(calls.mock.calls[0]![1]?.headers).toEqual({ Authorization: "Bearer sk_right" })
    expect(calls.mock.calls[1]![1]?.headers).toBeUndefined()
  })

  it.each([
    ["of another instance", () => jwks("ins_2"), "the secret key is of another instance"],
    ["with no signing keys", () => Response.json({}), "the secret key is of another instance"],
    [
      "Clerk refuses",
      () => new Response("sk_secret is invalid", { status: 401 }),
      "Clerk answered 401 for the secret key",
    ],
    // What fetch throws for a key pasted with a line break quotes the header.
    [
      "that cannot be sent",
      () => Promise.reject(new TypeError("Invalid header value: Bearer sk_secret")),
      "no answer from Clerk for the secret key",
    ],
  ])("refuses a key %s, without saying the key", async (name, answer, message) => {
    clerk(answer)
    await expect(checkLoginKey(`sk_secret ${name}`, HOST)).rejects.toThrow(new Error(message))
  })

  it("says that the key is missing without asking anybody", async () => {
    const calls = clerk(() => jwks("ins_1"))
    await expect(checkLoginKey(undefined, HOST)).rejects.toThrow("secret key missing")
    expect(calls).not.toHaveBeenCalled()
  })

  it("asks Clerk once a minute, however many ask", async () => {
    const calls = clerk(() => jwks("ins_1"))
    const start = Date.now()
    await Promise.all([checkLoginKey("sk_kept", HOST, start), checkLoginKey("sk_kept", HOST, start + 59_000)])
    expect(calls).toHaveBeenCalledTimes(2)
    await checkLoginKey("sk_kept", HOST, start + 61_000)
    expect(calls).toHaveBeenCalledTimes(4)
  })
})

describe("loginKeyState", () => {
  it("answers only ok or error, and keeps it for a minute in Cloudflare's cache", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const kept = new Map<string, Response>()
    const cache = {
      match: async (key: string) => kept.get(key)?.clone(),
      put: async (key: string, response: Response) => void kept.set(key, response),
    }
    vi.stubGlobal("caches", { default: cache })
    const ask = vi.fn(async () => Promise.reject(new Error("Clerk answered 401 for the secret key")))

    expect(await loginKeyState("login", "https://site.test", ask)).toEqual({ status: "error" })
    expect(await loginKeyState("login", "https://site.test", ask)).toEqual({ status: "error" })
    expect(ask).toHaveBeenCalledTimes(1)
    expect(log).toHaveBeenCalledTimes(1)
    expect(kept.get("https://site.test/__login-check/login")!.headers.get("Cache-Control")).toBe("max-age=60")
    expect(await loginKeyState("nextLogin", "https://site.test", async () => {})).toEqual({ status: "ok" })
    log.mockRestore()
  })

  it("still answers when the cache does not", async () => {
    const broken = () => Promise.reject(new Error("no cache"))
    vi.stubGlobal("caches", { default: { match: broken, put: broken } })
    expect(await loginKeyState("login", "https://site.test", async () => {})).toEqual({ status: "ok" })
  })
})

describe("instanceHost", () => {
  it("reads the address out of the publishable key", () => {
    expect(instanceHost(`pk_live_${btoa("clerk.site.test$")}`)).toBe("clerk.site.test")
    expect(() => instanceHost(undefined)).toThrow("publishable key missing")
    expect(() => instanceHost("nothing")).toThrow("publishable key missing")
  })
})
