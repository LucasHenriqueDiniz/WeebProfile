import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { SITE_ORIGIN } from "@/lib/site"
import { publishableKeyFrom } from "./publishable-key"

const toml = readFileSync(path.resolve(__dirname, "../../wrangler.toml"), "utf-8")
/** A publishable key is the instance's own address, in base64. */
const instanceOf = (key: string | undefined) => atob(key!.split("_")[2]!).replace(/\$$/, "")

describe("the login each build uses", () => {
  it("is production's own on the live site, at a subdomain of it", () => {
    const key = publishableKeyFrom(toml, true)
    expect(key).toMatch(/^pk_live_/)
    expect(instanceOf(key)).toBe(`clerk.${new URL(SITE_ORIGIN).host}`)
  })

  it("is the test instance in previews and local dev", () => {
    const key = publishableKeyFrom(toml, false)
    expect(key).toMatch(/^pk_test_/)
    expect(instanceOf(key)).toMatch(/\.clerk\.accounts\.dev$/)
  })

  it("is missing, and not another section's, when the section has none", () => {
    expect(publishableKeyFrom('[vars]\nOTHER = "1"\n[x]\nNEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_a"', true)).toBe(
      undefined
    )
    expect(publishableKeyFrom("", false)).toBe(undefined)
  })
})
