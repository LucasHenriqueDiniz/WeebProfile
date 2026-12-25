import { beforeEach, afterEach, describe, it, expect, vi } from "vitest"
import { onRequestGet } from "./health"

type Handler = typeof onRequestGet

const okEnv = () => ({
  DB: { prepare: () => ({ first: async () => ({ 1: 1 }) }) },
  SVGS_BUCKET: { head: async () => null },
  SVG_GENERATOR: { fetch: async () => new Response("SVG Generator is running!", { status: 200 }) },
  CLERK_SECRET_KEY: "sk_test_right",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: `pk_test_${btoa("clerk.test$")}`,
})

/** Clerk's signing keys, for a secret key and for an instance: "test" is of the old login, "live" of production's own. */
const signingKeys = async (url: string, init?: RequestInit) => {
  const asked = `${url} ${JSON.stringify(init?.headers ?? "")}`
  return Response.json({
    keys: [
      {
        kid: /sk_test_right|clerk\.test|accounts\.dev/.test(asked)
          ? "ins_test"
          : /sk_live_right|weebprofile/.test(asked)
            ? "ins_live"
            : "ins_other",
      },
    ],
  })
}
beforeEach(() => void vi.stubGlobal("fetch", signingKeys))
afterEach(() => vi.unstubAllGlobals())

const call = async (env: unknown): Promise<Response> =>
  (onRequestGet as unknown as (ctx: { request: Request; env: unknown }) => Promise<Response>)({
    request: new Request("https://site.test/api/health"),
    env,
  })

describe("GET /api/health", () => {
  it("reports ok with 200 when every dependency answers", async () => {
    const response = await call(okEnv())
    expect(response.status).toBe(200)

    const body = (await response.json()) as any
    expect(body.status).toBe("ok")
    expect(body.checks.d1.status).toBe("ok")
    expect(body.checks.r2.status).toBe("ok")
    expect(body.checks.generator.status).toBe("ok")
    expect(body.checks.login.status).toBe("ok")
    expect(body.checks).not.toHaveProperty("oldLogin")
  })

  it("asks for both keys once production has its own login, and is unhealthy without either", async () => {
    const own = {
      ...okEnv(),
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: `pk_live_${btoa("clerk.weebprofile.test$")}`,
      CLERK_LIVE_SECRET_KEY: "sk_live_right",
    }
    const right = (await (await call(own)).json()) as any
    expect(right).toMatchObject({ status: "ok", checks: { login: { status: "ok" }, oldLogin: { status: "ok" } } })

    for (const [name, wrong] of [
      ["login", { CLERK_LIVE_SECRET_KEY: "sk_test_right" }],
      ["login", { CLERK_LIVE_SECRET_KEY: undefined }],
      ["oldLogin", { CLERK_SECRET_KEY: "sk_live_right" }],
    ] as const) {
      const response = await call({ ...own, ...wrong })
      expect(response.status).toBe(503)
      const said = await response.text()
      // Only that: anybody can ask.
      expect(JSON.parse(said).checks[name]).toEqual({ status: "error" })
      expect(said).not.toContain("sk_")
    }

    const { CLERK_SECRET_KEY: _retired, ...withoutOld } = own
    expect(((await (await call(withoutOld)).json()) as any).checks).not.toHaveProperty("oldLogin")
  })

  // 503 is the contract: an uptime monitor pages on the status code, not on a
  // field inside a 200 body.
  it.each([
    ["d1", { DB: { prepare: () => ({ first: async () => Promise.reject(new Error("D1 down")) }) } }],
    ["r2", { SVGS_BUCKET: { head: async () => Promise.reject(new Error("R2 down")) } }],
    ["generator", { SVG_GENERATOR: { fetch: async () => new Response("nope", { status: 500 }) } }],
    ["login", { CLERK_SECRET_KEY: "sk_test_of_another" }],
  ])("returns 503 and names %s when it fails", async (name, override) => {
    const response = await call({ ...okEnv(), ...(override as object) })
    expect(response.status).toBe(503)

    const body = (await response.json()) as any
    expect(body.status).toBe("degraded")
    expect(body.checks[name].status).toBe("error")
  })

  it("treats a missing binding as a failure rather than a pass", async () => {
    const { DB: _omitted, ...withoutDb } = okEnv()
    const response = await call(withoutDb)
    expect(response.status).toBe(503)

    const body = (await response.json()) as any
    expect(body.checks.d1.reason).toMatch(/binding missing/i)
  })

  it("checks dependencies concurrently, not one after another", async () => {
    const slow = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
    const env = {
      DB: { prepare: () => ({ first: async () => slow(60) }) },
      SVGS_BUCKET: { head: async () => slow(60) },
      SVG_GENERATOR: { fetch: async () => slow(60).then(() => new Response("ok")) },
      CLERK_SECRET_KEY: "sk_test_right",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: okEnv().NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    }

    // Fake timers, not the wall clock: a 150 ms bound measured the machine's load. With
    // two D1 suites starting workerd alongside, it took 234-277 ms, longer than the
    // sequential 180 ms it was meant to rule out. Concurrent checks are all done once
    // 60 ms have passed; one after another, the second would still be waiting.
    vi.useFakeTimers()
    try {
      let done = false
      const response = call(env).then((r) => {
        done = true
        return r
      })
      await vi.advanceTimersByTimeAsync(60)
      expect(done).toBe(true)
      expect((await response).status).toBe(200)
    } finally {
      vi.useRealTimers()
    }
  })

  it("never caches, since a cached health check reports the past", async () => {
    const response = await call(okEnv())
    expect(response.headers.get("Cache-Control")).toBe("no-store")
  })

  it("does not let one slow dependency hide the others", async () => {
    const response = await call({ ...okEnv(), SVGS_BUCKET: { head: async () => Promise.reject(new Error("R2 down")) } })
    const body = (await response.json()) as any
    expect(body.checks.d1.status).toBe("ok")
    expect(body.checks.generator.status).toBe("ok")
    expect(body.checks.r2.status).toBe("error")
  })

  it("times each check, and says no more than ok of the login's", async () => {
    const { login, ...timed } = ((await (await call(okEnv())).json()) as any).checks
    for (const check of Object.values(timed) as any[]) {
      expect(typeof check.ms).toBe("number")
    }
    expect(login).toEqual({ status: "ok" })
  })
})

// Keep the type import honest without exporting anything from the test file.
const _typeCheck: Handler = onRequestGet
void _typeCheck
void vi
