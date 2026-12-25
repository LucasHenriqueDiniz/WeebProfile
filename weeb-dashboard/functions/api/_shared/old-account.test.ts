import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { ClerkAPIResponseError } from "@clerk/backend/errors"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { getPlatformProxy } from "wrangler"
import type { CloudflareEnv } from "./auth"
import { decryptSecret, encryptSecret } from "./secret-crypto"

// The database is a real one (workerd's SQLite) with production's migrations; the two Clerk instances are these.
interface Person {
  id: string
  username: string | null
  emailAddresses: { emailAddress: string; verification: { status: string } | null }[]
  externalAccounts: {
    provider: string
    providerUserId: string
    username: string | null
    verification: { status: string } | null
  }[]
}
const clerk = vi.hoisted(() => ({
  live: new Map<string, unknown>(),
  old: [] as unknown[],
  deleted: [] as string[],
  asked: 0,
  oldAnswers: true,
}))
vi.mock("./clerk", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./clerk")>()),
  getClerkClient: (key: string) => ({
    users: {
      getUser: async (id: string) => {
        if (key !== "sk_live_x") throw new Error(`the wrong instance was asked: ${key}`)
        if (!clerk.live.has(id)) throw new ClerkAPIResponseError("Not Found", { data: [], status: 404 })
        return clerk.live.get(id)
      },
      getUserList: async () => {
        if (key !== "sk_test_x") throw new Error(`the wrong instance was asked: ${key}`)
        clerk.asked++
        if (!clerk.oldAnswers) throw new Error("Clerk unavailable")
        return { data: clerk.old, totalCount: clerk.old.length }
      },
      deleteUser: async (id: string) => void clerk.deleted.push(`${key}:${id}`),
    },
  }),
}))

function person(
  id: string,
  {
    github,
    google,
    emails = [],
    unverified = [],
  }: Partial<Record<"github" | "google", string>> & {
    emails?: string[]
    unverified?: string[]
  }
): Person {
  const verification = { status: "verified" }
  const accounts = { oauth_github: github, oauth_google: google }
  return {
    id,
    username: null,
    emailAddresses: [
      ...emails.map((emailAddress) => ({ emailAddress, verification })),
      ...unverified.map((emailAddress) => ({ emailAddress, verification: { status: "unverified" } })),
    ],
    externalAccounts: Object.entries(accounts).flatMap(([provider, providerUserId]) =>
      providerUserId ? [{ provider, providerUserId, username: `name-${providerUserId}`, verification }] : []
    ),
  }
}

const KEY = btoa("0123456789abcdef0123456789abcdef")

describe("an account from before production's own login", { timeout: 30_000 }, () => {
  let proxy: Awaited<ReturnType<typeof getPlatformProxy<CloudflareEnv>>>
  let env: CloudflareEnv
  /** Another isolate each time: nothing of the one before is in memory. */
  let bringOldAccount: typeof import("./old-account").bringOldAccount

  beforeAll(async () => {
    proxy = await getPlatformProxy<CloudflareEnv>({ configPath: "wrangler.toml", persist: false })
    env = {
      ...proxy.env,
      CLERK_SECRET_KEY: "sk_test_x",
      CLERK_LIVE_SECRET_KEY: "sk_live_x",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_live_x",
    }
    const dir = path.join(__dirname, "../../../drizzle")
    for (const file of readdirSync(dir)
      .filter((name) => name.endsWith(".sql"))
      .sort())
      for (const statement of readFileSync(path.join(dir, file), "utf-8").split("--> statement-breakpoint"))
        if (statement.trim()) await env.DB.prepare(statement).run()
  }, 60_000)
  afterAll(async () => {
    await proxy?.dispose()
  })

  beforeEach(async () => {
    clerk.live.clear()
    clerk.old = []
    clerk.deleted = []
    clerk.asked = 0
    clerk.oldAnswers = true
    await env.DB.batch(
      ["profiles", "plugin_secrets", "svgs", "templates", "template_likes", "generation_starts", "account_moves"].map(
        (table) => env.DB.prepare(`DELETE FROM ${table}`)
      )
    )
    vi.resetModules()
    ;({ bringOldAccount } = await import("./old-account"))
  })

  const THEN = "2026-09-01T00:00:00.000Z"
  const insert = (table: string, row: Record<string, unknown>) =>
    env.DB.prepare(
      `INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row)
        .map(() => "?")
        .join(", ")})`
    )
      .bind(...Object.values(row))
      .run()

  /** A profile, two cards, a key, a template and a like. */
  async function leave(userId: string, { key = "a secret" } = {}) {
    await insert("profiles", {
      id: `p-${userId}`,
      user_id: userId,
      username: `at-${userId}`,
      created_at: THEN,
      updated_at: THEN,
    })
    for (const n of [1, 2])
      await insert("svgs", {
        id: `card-${userId}-${n}`,
        user_id: userId,
        slug: "card",
        name: "Card",
        plugins_config: "{}",
        ui_config: "{}",
        storage_path: `svgs/card-${userId}-${n}.svg`,
        updated_at: THEN,
        created_at: THEN,
      })
    await insert("plugin_secrets", {
      id: `k-${userId}`,
      user_id: userId,
      plugin: "github",
      key: "pat",
      value: await encryptSecret(key, KEY),
      created_at: THEN,
      updated_at: THEN,
    })
    await insert("templates", {
      id: `t-${userId}`,
      user_id: userId,
      name: "T",
      plugins_config: "{}",
      ui_config: "{}",
      created_at: THEN,
    })
    await insert("template_likes", { id: `l-${userId}`, user_id: userId, template_id: "one", created_at: THEN })
    await insert("generation_starts", { user_id: userId, started_at: THEN })
  }
  const rows = async <T = Record<string, unknown>>(sql: string, ...values: unknown[]) =>
    (
      await env.DB.prepare(sql)
        .bind(...values)
        .all<T>()
    ).results
  const cardsOf = async (userId: string) =>
    (await rows<{ id: string }>("SELECT id FROM svgs WHERE user_id = ? ORDER BY id", userId)).map(({ id }) => id)
  const everything = async () => ({
    profiles: await rows("SELECT * FROM profiles ORDER BY id"),
    svgs: await rows("SELECT * FROM svgs ORDER BY id"),
    keys: await rows("SELECT * FROM plugin_secrets ORDER BY id"),
    templates: await rows("SELECT * FROM templates ORDER BY id"),
    likes: await rows("SELECT * FROM template_likes ORDER BY id"),
  })

  it("comes with all it had, and nothing in it changes but the owner", async () => {
    await leave("old_a", { key: "ghp_of_a" })
    await leave("old_b")
    clerk.old = [person("old_a", { github: "77", emails: ["a@example.com"] }), person("old_b", { github: "88" })]
    clerk.live.set("new_a", person("new_a", { github: "77", emails: ["other@example.com"] }))
    const before = await everything()

    await bringOldAccount(env, "new_a")

    const owned = (table: Record<string, unknown>[]) =>
      table.map((row) => (row.user_id === "old_a" ? { ...row, user_id: "new_a" } : row))
    expect(await everything()).toEqual(Object.fromEntries(Object.entries(before).map(([k, v]) => [k, owned(v)])))
    // The same id is the same address in the READMEs, and the same file.
    expect(await cardsOf("new_a")).toEqual(["card-old_a-1", "card-old_a-2"])
    const [key] = await rows<{ value: string }>("SELECT value FROM plugin_secrets WHERE user_id = 'new_a'")
    expect(await decryptSecret(key!.value, KEY)).toBe("ghp_of_a")
    expect(await rows("SELECT old_user_id, new_user_id FROM account_moves")).toEqual([
      { old_user_id: "old_a", new_user_id: "new_a" },
    ])
  })

  it.each([
    ["the same Google account", { google: "g1" }, { google: "g1" }],
    ["the same e-mail, however it is written", { emails: ["Ana@Example.com"] }, { emails: ["ana@example.com"] }],
    ["GitHub before and its e-mail now", { github: "77", emails: ["a@x.dev"] }, { emails: ["a@x.dev"] }],
  ])("is found by %s", async (_how, old, now) => {
    await leave("old_a")
    clerk.old = [person("old_a", old)]
    clerk.live.set("new_a", person("new_a", now))
    await bringOldAccount(env, "new_a")
    expect(await cardsOf("new_a")).toHaveLength(2)
  })

  it.each([
    ["an e-mail not verified now", { emails: ["a@x.dev"] }, { unverified: ["a@x.dev"], github: "1" }],
    ["an e-mail not verified then", { unverified: ["a@x.dev"], github: "77" }, { emails: ["a@x.dev"] }],
    ["the same number in another platform", { github: "77" }, { google: "77" }],
    ["nothing in common", { github: "77", emails: ["a@x.dev"] }, { github: "78", emails: ["b@x.dev"] }],
  ])("is not given for %s", async (_how, old, now) => {
    await leave("old_a")
    clerk.old = [person("old_a", old)]
    clerk.live.set("new_x", person("new_x", now))
    await bringOldAccount(env, "new_x")
    expect(await cardsOf("old_a")).toHaveLength(2)
    expect(await cardsOf("new_x")).toEqual([])
    // Somebody new has a profile from here on, with the name from GitHub when there is one.
    expect(await rows("SELECT username FROM profiles WHERE user_id = 'new_x'")).toEqual([
      { username: "github" in now ? `name-${now.github}` : null },
    ])
  })

  it("comes once, whole, with the panel's first requests all at the same time", async () => {
    await leave("old_a")
    clerk.old = [person("old_a", { github: "77" })]
    clerk.live.set("new_a", person("new_a", { github: "77" }))
    const seen = await Promise.all(
      [1, 2, 3, 4].map(async () => {
        await bringOldAccount(env, "new_a")
        return cardsOf("new_a")
      })
    )
    expect(seen).toEqual(Array(4).fill(["card-old_a-1", "card-old_a-2"]))
    expect(await rows("SELECT user_id, username FROM profiles")).toEqual([{ user_id: "new_a", username: "at-old_a" }])
    const asked = clerk.asked
    await bringOldAccount(env, "new_a")
    expect(clerk.asked).toBe(asked)
  })

  it("stays where it was when Clerk does not answer, and comes on the next try", async () => {
    await leave("old_a")
    clerk.old = [person("old_a", { github: "77" })]
    clerk.live.set("new_a", person("new_a", { github: "77" }))
    clerk.oldAnswers = false
    const before = await everything()
    await expect(bringOldAccount(env, "new_a")).rejects.toThrow("Clerk unavailable")
    expect(await everything()).toEqual(before)
    clerk.oldAnswers = true
    await bringOldAccount(env, "new_a")
    expect(await cardsOf("new_a")).toHaveLength(2)
  })

  it("joins two of the same person, with the key and the profile of the one used last", async () => {
    await leave("old_last", { key: "last" })
    await leave("old_first", { key: "first" })
    clerk.old = [person("old_last", { github: "77" }), person("old_first", { emails: ["a@x.dev"] })]
    clerk.live.set("new_a", person("new_a", { github: "77", emails: ["a@x.dev"] }))
    await bringOldAccount(env, "new_a")
    expect(await cardsOf("new_a")).toHaveLength(4)
    const keys = await rows<{ user_id: string; value: string }>("SELECT user_id, value FROM plugin_secrets ORDER BY id")
    expect(keys.map(({ user_id }) => user_id)).toEqual(["old_first", "new_a"])
    expect(await decryptSecret(keys[1]!.value, KEY)).toBe("last")
    expect(await rows("SELECT username FROM profiles WHERE user_id = 'new_a'")).toEqual([{ username: "at-old_last" }])
  })

  it("asks nobody for an account just deleted, nor once the old instance is retired", async () => {
    await bringOldAccount(env, "gone")
    await bringOldAccount({ ...env, CLERK_SECRET_KEY: "" }, "whoever")
    expect(await rows("SELECT * FROM profiles")).toEqual([])
    expect(clerk.asked).toBe(0)
  })

  it("goes back as it was with the undo script, with what was made since", async () => {
    await leave("old_a")
    await leave("old_b")
    clerk.old = [person("old_a", { github: "77" }), person("old_b", { github: "88" })]
    clerk.live.set("new_a", person("new_a", { github: "77" }))
    const before = await everything()
    await bringOldAccount(env, "new_a")
    await insert("template_likes", { id: "since", user_id: "new_a", template_id: "two", created_at: THEN })

    const script = readFileSync(path.join(__dirname, "../../../scripts/sql/undo-login-move.sql"), "utf-8")
    for (const statement of script.replace(/^--.*$/gm, "").split(";"))
      if (statement.trim()) await env.DB.prepare(statement).run()

    const likes = [...before.likes, { id: "since", user_id: "old_a", template_id: "two", created_at: THEN }]
    expect(await everything()).toEqual({ ...before, likes })
    expect(await rows("SELECT * FROM account_moves")).toEqual([])
  })

  it("is deleted on both sides when the person deletes their account, with what two of them could not join", async () => {
    await leave("old_a", { key: "last" })
    await leave("old_b", { key: "first" })
    clerk.old = [person("old_a", { github: "77" }), person("old_b", { github: "77" })]
    clerk.live.set("new_a", person("new_a", { github: "77" }))
    vi.doMock("./auth", async (importOriginal) => ({
      ...(await importOriginal<typeof import("./auth")>()),
      getAuthUserId: async () => {
        await bringOldAccount(env, "new_a")
        return "new_a"
      },
    }))
    const { onRequestDelete } = await import("../account/index")
    const request = new Request("http://local/api/account", { method: "DELETE" })
    expect((await onRequestDelete({ request, env } as never)).status).toBe(200)
    vi.doUnmock("./auth")
    expect(clerk.deleted).toEqual(["sk_test_x:old_a", "sk_test_x:old_b", "sk_live_x:new_a"])
    expect(await everything()).toEqual({ profiles: [], svgs: [], keys: [], templates: [], likes: [] })
    expect(await rows("SELECT * FROM account_moves")).toEqual([])
  })
})
