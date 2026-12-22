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

describe("SvgLibraryCard of a card whose last generation failed", () => {
  it("keeps the last good image, which the README still shows, next to the failed status", () => {
    const html = draw({ status: "failed", storageUrl: "https://r2.example/svg_1.svg" })
    expect(html).toContain("https://r2.example/svg_1.svg")
    expect(html).toContain("status.failed")
  })

  it("shows the empty frame when there never was an image", () => {
    const html = draw({ status: "failed", storageUrl: null })
    expect(html).not.toContain("<img")
    expect(html).toContain("status.failed")
  })
})
