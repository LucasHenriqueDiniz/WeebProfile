import path from "node:path"
import { describe, expect, it } from "vitest"
import { unstable_readConfig as readConfig } from "wrangler"

// Every PR has a preview deploy, open to anyone with its address. Until 24/12/2026 they all wrote
// to production's database and bucket, and their generator read the real keys of its users.
const root = path.resolve(__dirname, "../..")
interface Deploy {
  name?: string
  d1_databases: { database_id?: string; database_name?: string }[]
  r2_buckets: { bucket_name?: string }[]
  services?: { service: string }[]
  triggers: { crons?: string[] }
  vars: Record<string, unknown>
}
const read = (project: string, env?: "preview"): Deploy =>
  readConfig({ config: path.join(root, project, "wrangler.toml"), env }, { hideWarnings: true })

/** Every database, bucket and Worker a deploy reaches. */
const reaches = (config: Deploy) => [
  ...config.d1_databases.flatMap((db) => [db.database_id, db.database_name]),
  ...config.r2_buckets.map((bucket) => bucket.bucket_name),
  ...(config.services ?? []).map((worker) => worker.service),
]

/** A cache of public anime data, with nothing of a user of this site. */
const SHARED = ["jikan-edge"]

const live = { dashboard: read("weeb-dashboard"), generator: read("svg-generator") }
const preview = { dashboard: read("weeb-dashboard", "preview"), generator: read("svg-generator", "preview") }

describe("a preview deploy", () => {
  it("reaches no database, bucket or Worker of production", () => {
    const production = new Set([...reaches(live.dashboard), ...reaches(live.generator), live.generator.name])
    const shared = [...reaches(preview.dashboard), ...reaches(preview.generator)].filter((one) => production.has(one))
    expect(shared).toEqual(SHARED)
  })

  it("has one database and one bucket, the same in the site and in its generator", () => {
    expect(preview.dashboard.d1_databases).toHaveLength(1)
    expect(preview.dashboard.d1_databases[0]!.database_id).toBe(preview.generator.d1_databases[0]!.database_id)
    expect(preview.dashboard.r2_buckets[0]!.bucket_name).toBe(preview.generator.r2_buckets[0]!.bucket_name)
    expect(preview.dashboard.services![0]!.service).toBe(preview.generator.name)
    expect(preview.dashboard.vars.R2_PUBLIC_URL).not.toBe(live.dashboard.vars.R2_PUBLIC_URL)
  })

  it("has no scheduled task, and nothing that points it to production's site", () => {
    expect(live.generator.triggers.crons).not.toEqual([])
    expect(preview.generator.triggers.crons).toEqual([])
    expect(preview.generator.vars.DASHBOARD_URL).toBeUndefined()
  })

  it("does not delete a person's login while production signs in with the same Clerk", () => {
    const key = "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"
    if (preview.dashboard.vars[key] === live.dashboard.vars[key]) {
      expect(preview.dashboard.vars.KEEP_LOGIN_ON_DELETE).toBe("true")
    }
    expect(live.dashboard.vars.KEEP_LOGIN_ON_DELETE).toBeUndefined()
  })
})
