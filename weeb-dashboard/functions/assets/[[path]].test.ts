import { describe, it, expect } from "vitest"

// Imported inside each test, not at the top level: the Pages build compiles every file
// under functions/, tests included, for ES2020, where top-level await is a build error.
const serve = async (fromAssets: Response) => {
  const { onRequest } = await import("./[[path]]")
  return onRequest({ next: async () => fromAssets } as never)
}

describe("/assets/*", () => {
  it("passes a chunk that exists through untouched, with the headers it came with", async () => {
    const chunk = new Response("export const a = 1", {
      headers: {
        "Content-Type": "application/javascript",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    })

    const response = await serve(chunk)

    expect(response).toBe(chunk)
  })

  it("answers a missing chunk with 404 no-store instead of the SPA's index.html", async () => {
    const spaFallback = new Response("<!doctype html><html></html>", {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    })

    const response = await serve(spaFallback)

    expect(response.status).toBe(404)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(response.headers.get("Content-Type")).not.toContain("text/html")
  })
})
