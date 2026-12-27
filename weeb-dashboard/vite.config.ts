import { readFileSync } from "node:fs"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import path from "path"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { writePublicPages } from "./lib/seo/public-pages"
import { LANDING_PLUGINS } from "./lib/landing/landing-plugins"
import { publishableKeyFrom } from "./lib/auth/publishable-key"
import { hashedAssets } from "./lib/hashed-assets"
import { isDemoBuild, noDemo } from "./lib/demo/build"
import { isSuspended } from "./lib/plugins/suspended"

/**
 * The SPA needs the publishable key at build time. On Cloudflare it always comes from wrangler.toml,
 * which is what the Functions read: the variable that used to be set in the Pages settings could
 * leave the two on different instances, and then nobody signs in. Elsewhere the environment wins.
 */
function setPublishableKey(production: boolean) {
  const key = publishableKeyFrom(readFileSync(path.resolve(__dirname, "wrangler.toml"), "utf-8"), production)
  if (key && (process.env.CF_PAGES || !process.env.VITE_CLERK_PUBLISHABLE_KEY))
    process.env.VITE_CLERK_PUBLISHABLE_KEY = key
}

/** The public pages as HTML files of their own, once index.html is written. */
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

export default defineConfig(({ command }) => {
  // A preview deploy or local dev: with the demonstration and the test login.
  const demo = isDemoBuild(command, process.env)
  setPublishableKey(!demo)
  return {
    define: { __DEMO__: JSON.stringify(demo) },
    plugins: [react(), publicPages(), noDemo(demo), hashedAssets()],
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
  }
})
