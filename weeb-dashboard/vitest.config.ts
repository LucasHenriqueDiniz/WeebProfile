import path from "node:path"
import { defineConfig } from "vitest/config"

/**
 * Separate from vite.config.ts on purpose. These tests cover the Pages Functions,
 * which are plain TypeScript running in the Workers runtime, and the locale files
 * (plain JSON) -- pulling in the app's React plugin and path aliases would only add
 * surface for the test run to break on.
 */
export default defineConfig({
  define: { __DEMO__: "false" },
  // Only the "@" alias, the same as vite.config.ts: the stores import through it.
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    // The modules under test use Web Crypto and fetch, both global in Node 22.
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    // Miniflare and jsdom start inside the first test that needs them, slow on a busy machine.
    testTimeout: 20_000,
    // The .tsx ones render a page or component: each asks for jsdom in its first line.
    include: [
      "functions/**/*.test.ts",
      "hooks/**/*.test.{ts,tsx}",
      "i18n/**/*.test.ts",
      "lib/**/*.test.ts",
      "stores/**/*.test.ts",
      "components/**/*.test.tsx",
      "src/**/*.test.tsx",
    ],
  },
})
