import { defineConfig } from "tsup"

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "plugins/index": "src/plugins/index.ts",
    "plugins/metadata": "src/plugins/metadata.ts",
    "plugins/flatten-config": "src/plugins/flatten-config.ts",
    "plugins/manager": "src/plugins/manager.ts",
    "plugins/tags": "src/plugins/tags.ts",
    "plugins/websites/items": "src/plugins/websites/services/items.ts",
    "plugins/websites/drawings": "src/plugins/websites/custom/draw.ts",
    "styles/index": "src/styles/index.ts",
    "styles/server": "src/styles/server.ts",
    "fonts/server": "src/fonts/index.ts",
    "themes/index": "src/themes/index.ts",
    "themes/theme-utils": "src/themes/theme-utils.ts",
    "templates/index": "src/templates/index.ts",
    custom: "src/custom.ts",
  },
  format: ["esm"],
  // The declarations take some 2.2 GB of heap with 21 plugins. Node's default limit is lower on
  // a machine with little memory, and the macOS runner of the CI stopped there with
  // ERR_WORKER_OUT_OF_MEMORY. Hence the --max-old-space-size of the build script, which reaches
  // the worker that writes them.
  dts: true,
  bundle: true, // Explicitly enable bundling
  // Code shared between entry points goes into one chunk instead of being copied
  // into each of them. Without it, plugins/* and styles/* each carried a full copy
  // of every plugin (and a PluginManager singleton of their own), so the dashboard
  // preview, which imports both, shipped the plugin code twice. The generator is
  // not affected either way: its tsconfig paths resolve this package to src/.
  // Chunk imports are relative with a .js extension, which verify-no-relative-imports
  // accepts.
  splitting: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  platform: "node",
  outDir: "dist",
  treeshake: true,
  // Bundle all internal dependencies (everything from src/)
  noExternal: [/^@weeb\/weeb-plugins/],
  // Ensure all relative imports get .js extension
  esbuildOptions(options) {
    options.mainFields = ["module", "main"]
  },
})
