import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useWizardBootstrapStore } from "./wizard-bootstrap-store"

vi.mock("@/lib/api", () => ({ profileApi: { get: async () => ({ profile: null }) } }))

/** The reads of the list under way, in the order they started; each is answered by hand. */
let reads: { answer: (updatedAt: string) => void; fail: () => void }[]

const store = () => useWizardBootstrapStore.getState()
const settle = () => new Promise((resolve) => setTimeout(resolve))
/** When the GitHub token was saved, which tells one answer from the other. */
const listed = () => store().secretsPresence.github?.pat?.updatedAt

beforeEach(() => {
  reads = []
  vi.stubGlobal(
    "fetch",
    () =>
      new Promise<Response>((resolve, reject) =>
        reads.push({
          answer: (updatedAt) =>
            resolve(Response.json({ presence: { github: { pat: { exists: true, updatedAt } } }, missingSecrets: [] })),
          fail: () => reject(new Error("offline")),
        })
      )
  )
  store().reset()
})
afterEach(() => void vi.unstubAllGlobals())

describe("two reads of the list of saved keys at once", () => {
  /** An editor opening, and a key removed in Settings before it had the list. */
  async function start() {
    const opening = store().bootstrap()
    await settle()
    const again = store().refreshSecretsPresence()
    return { opening, again, older: reads[0]!, newer: reads[1]! }
  }

  it("has a list as soon as it says so", async () => {
    const { opening, again, older, newer } = await start()
    older.answer("older")
    await opening
    expect(store().initialized).toBe(true)
    expect(listed()).toBe("older")
    newer.answer("newer")
    await again
    expect(listed()).toBe("newer")
  })

  it("keeps the newer answer when the older lands last", async () => {
    const { opening, again, older, newer } = await start()
    newer.answer("newer")
    await again
    older.answer("older")
    await opening
    expect(store().initialized).toBe(true)
    expect(listed()).toBe("newer")
  })

  it("takes the older answer when the newer read fails", async () => {
    const { opening, again, older, newer } = await start()
    newer.fail()
    await again
    expect(store().initialized).toBe(false)
    older.answer("older")
    await opening
    expect(store().initialized).toBe(true)
    expect(listed()).toBe("older")
  })
})

describe("a key just saved", () => {
  const keysOf = (own: object) =>
    useWizardBootstrapStore.setState({
      secretsPresence: { github: {}, github_repo: { pat: own as { exists: boolean } } },
    })

  it("counts for the plugin that reads it too", () => {
    keysOf({ exists: false })
    store().updateSecretsPresenceOptimistic("github", "pat")
    expect(store().secretsPresence.github_repo?.pat).toMatchObject({ exists: true, shared: true })
  })

  it("leaves alone the key that plugin has of its own", () => {
    keysOf({ exists: true, updatedAt: "before" })
    store().updateSecretsPresenceOptimistic("github", "pat")
    expect(store().secretsPresence.github_repo?.pat).toEqual({ exists: true, updatedAt: "before" })
  })
})
