// The pack, in the units of its drawings: stretched to the width it has, with even outlines.
export const WIDTH = 340
export const TEAR = 52
export const HEIGHT = 380
/** An edge of teeth, going right or back. */
const teeth = (y: number, size: number, count: number, back = false) =>
  Array.from({ length: count * 2 + 1 }, (_, i) => {
    const x = (WIDTH / (count * 2)) * (back ? count * 2 - i : i)
    return `L${x.toFixed(1)} ${i % 2 ? y - size : y}`
  }).join("")
const outline = (path: string) => `M${path.slice(1)}Z`
export const STRIP = outline(teeth(13, 11, 17) + teeth(TEAR, 7, 9, true))
export const BODY = outline(teeth(7, 7, 9) + `L${WIDTH} ${HEIGHT - TEAR}L0 ${HEIGHT - TEAR}`)
/** The bottom seal, over the foil that slides behind it. */
export const SEAL = 30
export const FOOT = `M0 0L0 ${SEAL - 2}${teeth(SEAL - 2, 11, 17)}L${WIDTH} 0`

const CLOSED = outline(teeth(13, 11, 17) + teeth(HEIGHT - 2, 11, 17, true))

/** A closed pack with nothing on it. */
export function TemplatePackShape() {
  return (
    <>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="mx-auto block h-[380px] w-full max-w-[340px]"
      >
        <path d={CLOSED} className="fill-foreground/10" />
      </svg>
      <div className="mt-5 h-4 w-11/12 rounded-lg bg-foreground/10" />
      <div className="mt-2.5 h-4 w-3/5 rounded-lg bg-foreground/10" />
    </>
  )
}
