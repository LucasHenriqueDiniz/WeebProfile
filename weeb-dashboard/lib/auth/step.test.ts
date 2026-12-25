import { describe, expect, it } from "vitest"
import { authStep } from "./step"

describe("where the person is in signing in", () => {
  it.each([
    ["/login", "start"],
    ["/login/", "start"],
    ["/signup", "start"],
    ["/login/create", "create"],
    ["/login/sso-callback", "back"],
    ["/signup/sso-callback", "back"],
    ["/login/create/sso-callback", "back"],
    ["/login/factor-one", "inside"],
    ["/login/reset-password", "inside"],
    ["/login/create/verify-email-address", "inside"],
    ["/signup/verify-email-address", "inside"],
    ["/signup/continue", "inside"],
  ])("%s is %s", (path, step) => expect(authStep(path)).toBe(step))
})
