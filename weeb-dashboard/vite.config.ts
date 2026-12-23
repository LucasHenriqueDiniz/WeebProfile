import { readFileSync } from "node:fs"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import path from "path"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { writePublicPages } from "./lib/seo/public-pages"
import { LANDING_PLUGINS } from "./lib/landing/landing-plugins"
import { isDemoBuild } from "./lib/demo/build"
import { isSuspended } from "./lib/plugins/suspended"

/**
 * The Clerk publishable key the Functions read, from [vars] in wrangler.toml. It is
 * public by design (it ships in the bundle) and already committed there.
 *
 * The SPA needs it at build time as VITE_CLERK_PUBLISHABLE_KEY, and that variable only
 * existed in the Pages production environment: every preview deploy built without
 * it and showed "auth not configured" on /login, so no PR could be tested signed in.
 * A VITE_CLERK_PUBLISHABLE_KEY in the environment still wins.
 */
function publishableKeyFromWranglerToml(): string | undefined {
  const toml = readFileSync(path.resolve(__dirname, "wrangler.toml"), "utf-8")
  const vars = toml.split(/^\[vars\]$/m)[1]?.split(/^\[/m)[0] ?? ""
  return vars.match(/^NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY\s*=\s*"(pk_[^"]+)"/m)?.[1]
}

process.env.VITE_CLERK_PUBLISHABLE_KEY ||= publishableKeyFromWranglerToml()

/** `/plugins` and `/templates` as HTML files of their own, once index.html is written. */
function publicPages(): Plugin {
  return {
    name: "weeb-public-pages",
    apply: "build",
    closeBundle() {
      const names = LANDING_PLUGINS.flatMap((id) => {
        const plugin = PLUGINS_METADATA[id as keyof typeof PLUGINS_METADATA]
        return plugin && !isSuspended(id) ? [[id, plugin.displayName] as const] : []
      })
      writePublicPages(__dirname, path.resolve(__dirname, "dist"), Object.fromEntries(names))
    },
  }
}

/** Stops a build that is not a preview deploy if anything of the demonstration is left in it. */
export function noDemo(isDemo: boolean): Plugin {
  return {
    name: "weeb-no-demo",
    apply: "build",
    generateBundle(_options, bundle) {
      if (isDemo) return
      const left = Object.values(bundle).flatMap((file) =>
        file.type === "chunk"
          ? Object.entries(file.modules)
              .filter(([id, module]) => /\/(lib|components)\/demo\//.test(id) && module.renderedLength > 0)
              .map(([id]) => path.relative(__dirname, id))
          : []
      )
      if (left.length > 0) this.error(`The demonstration is in a build that is not a preview: ${left.join(", ")}`)
    },
  }
}

export default defineConfig(({ command }) => ({
  define: { __DEMO__: JSON.stringify(isDemoBuild(command, process.env)) },
  plugins: [react(), publicPages(), noDemo(isDemoBuild(command, process.env))],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  server: {
    port: 3000,
  },
}))
