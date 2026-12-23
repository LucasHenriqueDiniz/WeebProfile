/** `empty`: an account with no cards. `cards`: a library in use. */
export type DemoState = "empty" | "cards"

const KEY = "weeb:demo"
const isState = (value: string | null): value is DemoState => value === "empty" || value === "cards"

/**
 * The demonstration this tab is in, or null. `?demo=empty` or `?demo=cards` turns it on for
 * the tab and `?demo=off` ends it. Always null outside a demo build.
 */
export function demoState(): DemoState | null {
  if (!__DEMO__) return null
  try {
    const asked = new URLSearchParams(window.location.search).get("demo")
    if (asked === "off") sessionStorage.removeItem(KEY)
    else if (isState(asked)) sessionStorage.setItem(KEY, asked)
    const stored = sessionStorage.getItem(KEY)
    return isState(stored) ? stored : null
  } catch {
    return null
  }
}

export const DEMO_USER = {
  id: "demo-user",
  email: "sora@example.com",
  user_metadata: {
    user_name: "sora-demo",
    github_login: "sora-demo",
    preferred_username: "sora-demo",
    login: "sora-demo",
    full_name: "Sora",
    avatar_url: "/sora/sora-head.webp",
    picture: "/sora/sora-head.webp",
    name: "Sora",
  },
}
