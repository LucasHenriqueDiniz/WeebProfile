/**
 * A drawing as a picture of its own, for an `<img>`: a drawing may come from another account
 * and never goes into the page itself. An `<img>` loads nothing from outside, so the font and
 * the theme's colors go inside it, and it stands still.
 */

const SMIL = "animate, animateTransform, animateMotion, animateColor, set, discard"
const STILL = "*,*::before,*::after{animation:none!important;transition:none!important}"
const WEIGHTS = [
  [400, "regular"],
  [500, "500"],
  [600, "600"],
  [700, "700"],
] as const

let embedded: Promise<string> | undefined

async function base64(url: string): Promise<string> {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`)
  const bytes = new Uint8Array(await answer.arrayBuffer())
  let binary = ""
  for (let from = 0; from < bytes.length; from += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(from, from + 0x8000))
  }
  return btoa(binary)
}

/** Poppins as `@font-face` rules that carry the files, read once. Empty when it cannot be read. */
export function drawingFonts(): Promise<string> {
  embedded ??= Promise.all(
    WEIGHTS.map(async ([weight, file]) => {
      const data = await base64(`/api/fonts/Poppins/poppins-v24-latin_latin-ext-${file}.woff2`)
      return `@font-face{font-family:'Poppins';font-weight:${weight};src:url(data:font/woff2;base64,${data}) format('woff2')}`
    })
  )
    .then((faces) => faces.join(""))
    .catch(() => {
      // The system's font until the next try
      embedded = undefined
      return ""
    })
  return embedded
}

/** `drawing`: the `svg` of `drawCustom`. `variables`: the card's theme, by name. */
export function drawingImage(
  drawing: string,
  { fonts, variables }: { fonts: string; variables: Record<string, string> }
): string {
  const page = new DOMParser().parseFromString(drawing, "image/svg+xml")
  const root = page.documentElement
  root.querySelectorAll(SMIL).forEach((moving) => moving.remove())
  // What the card's box gives a drawing without a font of its own. An attribute, so that any rule of its wins
  if (!root.hasAttribute("font-family")) root.setAttribute("font-family", "Poppins, sans-serif")
  const theme = Object.entries(variables)
    .filter(([name, value]) => name.startsWith("--") && !/[;{}<]/.test(value))
    .map(([name, value]) => `${name}:${value}`)
    .join(";")
  const style = page.createElementNS("http://www.w3.org/2000/svg", "style")
  style.textContent = `${fonts}:root{${theme}}${STILL}`
  root.prepend(style)
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(root))}`
}
