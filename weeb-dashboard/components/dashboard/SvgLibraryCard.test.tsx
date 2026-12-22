// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"
import type { Svg } from "@/lib/db/schema"
import { setUpEnglish } from "@/lib/test-i18n"
import { SvgLibraryCard } from "./SvgLibraryCard"

const nothing = () => {}

function draw(fields: Partial<Svg>) {
  const svg = { id: "svg_1", name: "My card", slug: "my-card", size: "half", style: "default", ...fields } as Svg
  return renderToStaticMarkup(
    <SvgLibraryCard
      svg={svg}
      index={0}
      imageErrored={false}
      onImageError={nothing}
      onImageLoad={nothing}
      onCopyUrl={nothing}
      onView={nothing}
      onEdit={nothing}
      onForceGenerate={nothing}
      onDelete={nothing}
      isGenerating={false}
      isDeleting={false}
      t={(key) => key}
    />
  )
}

beforeAll(setUpEnglish)

describe("SvgLibraryCard of a card that is not ready", () => {
  it.each(["failed", "generating", "pending"])(
    "keeps the last good image, which the README shows, when %s",
    (status) => {
      const html = draw({ status, storageUrl: "https://r2.example/svg_1.svg" })
      expect(html).toContain("https://r2.example/svg_1.svg")
      expect(html).toContain(`status.${status}`)
    }
  )

  it.each([
    ["failed", "more than 30 minutes ago", 31],
    ["generating", "less than 30 minutes ago", 29],
  ])("says %s when the generation started %s", (label, _, minutes) => {
    const updatedAt = new Date(Date.now() - minutes * 60 * 1000).toISOString()
    expect(draw({ status: "generating", updatedAt })).toContain(`status.${label}`)
  })

  it("shows the empty frame when there never was an image", () => {
    const html = draw({ status: "failed", storageUrl: null })
    expect(html).not.toContain("<img")
    expect(html).toContain("status.failed")
  })
})
