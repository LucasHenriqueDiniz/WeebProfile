import { readdirSync } from "node:fs"
import path from "node:path"
import type { Plugin } from "vite"

/** What Vite adds to a name: a dash and eight characters of the content's hash. */
const HASHED_NAME = /-[\w-]{8}\.\w+$/

/**
 * Stops the build when a file under `/assets/` could change and keep its name.
 *
 * Browsers keep those files for a year and never ask again (public/_headers), so such a file would
 * stay old for whoever has it. Two things put one there: `public/assets/`, which Vite copies with
 * the names it has, and an output name set without `[hash]`. The first is told by the file not
 * being the bundler's, since `logo-original.svg` looks like it has a hash.
 */
export function hashedAssets(): Plugin {
  return {
    name: "weeb-hashed-assets",
    apply: "build",
    writeBundle({ dir }, bundle) {
      const left = readdirSync(path.join(dir!, "assets"), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(dir!, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
        .filter((file) => !(file in bundle) || !HASHED_NAME.test(file))
      if (left.length > 0)
        this.error(
          `Browsers keep /assets/ for a year, and these files have no hash in the name: ${left.join(", ")}. ` +
            "Import the file from the code, or put it in another folder of public/."
        )
    },
  }
}
