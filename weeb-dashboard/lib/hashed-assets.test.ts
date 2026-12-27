import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { build, type Rollup } from "vite"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { hashedAssets } from "./hashed-assets"

let root: string

function write(file: string, text: string) {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  writeFileSync(path.join(root, file), text)
}

/** A real build of a page with one script and one style. */
const buildSite = (output: Rollup.OutputOptions = {}) =>
  build({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [hashedAssets()],
    build: { rollupOptions: { output } },
  })

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "hashed-assets-")))
  write("index.html", '<script type="module" src="/main.js"></script>')
  write("main.js", 'import "./style.css"\nconsole.log("site")')
  write("style.css", "body { color: red }")
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

describe("files kept for a year", () => {
  it("accepts what the bundler names, and leaves the rest of public/ alone", async () => {
    write("public/robots.txt", "User-agent: *")
    await expect(buildSite()).resolves.toBeDefined()
  })

  it("stops the build when public/ puts a file in /assets/, even with a name that looks hashed", async () => {
    write("public/assets/logo-original.svg", "<svg/>")
    write("public/assets/img/photo.png", "")
    await expect(buildSite()).rejects.toThrow(
      /no hash in the name: (?=.*assets\/logo-original\.svg)(?=.*assets\/img\/photo\.png)/
    )
  })

  it.each([
    ["script", { entryFileNames: "assets/[name].js" }, "assets/index.js"],
    ["style", { assetFileNames: "assets/[name][extname]" }, "assets/index.css"],
  ])("stops the build when the %s loses its hash", async (_kind, output, file) => {
    await expect(buildSite(output)).rejects.toThrow(`no hash in the name: ${file}.`)
  })

  it("is the only cache rule of the static files", () => {
    const rules = readFileSync(path.resolve(__dirname, "../public/_headers"), "utf-8")
      .split(/\n(?=\/)/)
      .filter((rule) => /^\s+Cache-Control:/im.test(rule))
      .map((rule) => rule.split("\n").slice(0, 2))
    expect(rules).toEqual([["/assets/*", "  Cache-Control: public, max-age=31536000, immutable"]])
  })
})
