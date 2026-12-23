import { SECTION_PREVIEWS } from "@/lib/config/section-previews"

type Style = "default" | "terminal"

/**
 * One SVG out of the example images of its sections, one under the other: what a card made in
 * the demonstration shows, where the real site publishes what the generator drew.
 */
export async function composeCard(
  plugins: { plugin: string; sections: string[] }[],
  style: Style,
  size: "half" | "full"
): Promise<string> {
  const width = size === "full" ? 830 : 415
  const files = await Promise.all(
    plugins.flatMap(({ plugin, sections }) =>
      sections.map(async (section) => {
        const box = SECTION_PREVIEWS[plugin]?.[section]?.[style] ?? SECTION_PREVIEWS[plugin]?.[section]?.default
        const file = box && (await fetch(`/previews/${plugin}/${style}/${section}.svg`))
        return { box, text: file?.ok ? await file.text() : "" }
      })
    )
  )
  const parts: string[] = []
  let y = 0
  for (const { box, text } of files) {
    if (!box || !text.startsWith("<svg")) continue
    const height = Math.round((box[1] * width) / box[0])
    parts.push(
      text.replace(/^<svg([^>]*)>/, (_, attributes: string) => `<svg${placed(attributes, box, width, height, y)}>`)
    )
    y += height
  }
  const body = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${y || 60}">${parts.join("")}</svg>`
  // The "#" keeps the address valid when the pages add "?v=…" to it.
  return `${URL.createObjectURL(new Blob([body], { type: "image/svg+xml" }))}#`
}

function placed(attributes: string, box: readonly [number, number], width: number, height: number, y: number): string {
  const kept = attributes.replace(/\s(width|height|x|y|viewBox)="[^"]*"/g, "")
  return `${kept} x="0" y="${y}" width="${width}" height="${height}" viewBox="0 0 ${box[0]} ${box[1]}"`
}
