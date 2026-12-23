/**
 * Whether this build carries the demonstration: the signed-in pages with made-up cards and
 * an account that does not exist, so a preview deploy can be looked at without signing in.
 *
 * Only on Cloudflare's preview deploys (any branch but the production one) and under
 * `vite dev`. Everything else, production and a manual `pnpm run deploy` included, compiles
 * `__DEMO__` to `false`, and the bundler drops the code behind it. `noDemo` (vite.config.ts)
 * fails the build if any of it is left, in the CI as in production.
 */
export function isDemoBuild(command: "build" | "serve", env: Record<string, string | undefined>): boolean {
  if (command === "serve") return true
  return env.CF_PAGES === "1" && !!env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== "main"
}
