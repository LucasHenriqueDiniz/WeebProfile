/**
 * Where the person is in signing in. Clerk's forms move under /login and /signup by themselves
 * (routing="path"): `start` is the page's own address, `create` is /login going on to a new account,
 * `back` is coming back from GitHub or Google, and `inside` the rest: the code sent by e-mail, the
 * password, choosing a new one. Clerk knows which of those it is, and says it.
 */
export type AuthStep = "start" | "create" | "back" | "inside"

export function authStep(path: string): AuthStep {
  const rest = path.replace(/^\/(login|signup)\/?/, "").replace(/\/$/, "")
  if (rest === "") return "start"
  if (rest === "create") return "create"
  return rest === "sso-callback" || rest === "create/sso-callback" ? "back" : "inside"
}
