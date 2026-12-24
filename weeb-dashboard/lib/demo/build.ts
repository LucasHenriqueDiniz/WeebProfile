import type { Plugin } from "vite"

/**
 * Whether this build carries the demonstration: the signed-in pages with made-up cards and
 * an account that does not exist, so a preview deploy can be looked at without signing in.
 *
 * Only on Cloudflare's preview deploys (any branch but the production one) and under
 * `vite dev`. Everything else, production and a manual `pnpm run deploy` included, compiles
 * `__DEMO__` to `false`, and the bundler drops the code behind it. `noDemo`, below, fails
 * the build if any of it is left, in the CI as in production.
 */
export function isDemoBuild(command: "build" | "serve", env: Record<string, string | undefined>): boolean {
  if (command === "serve") return true
  return env.CF_PAGES === "1" && !!env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== "main"
}

/** Stops a build that is not a preview deploy if anything of the demonstration is left in it. */
export function noDemo(isDemo: boolean) {
  return {
    name: "weeb-no-demo",
    apply: "build",
    generateBundle(_options, bundle) {
      if (isDemo) return
      const left = Object.values(bundle).flatMap((file) =>
        file.type === "chunk"
          ? Object.entries(file.modules).flatMap(([id, module]) =>
              /\/(lib|components)\/demo\//.test(id) && module.renderedLength > 0
                ? [id.replace(/^.*weeb-dashboard\//, "")]
                : []
            )
          : []
      )
      if (left.length > 0) this.error(`The demonstration is in a build that is not a preview: ${left.join(", ")}`)
    },
  } satisfies Plugin
}
