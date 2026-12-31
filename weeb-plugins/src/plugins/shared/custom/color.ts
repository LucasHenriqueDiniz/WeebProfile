/** Colors as a drawing and a plugin reckon with them. */

const HEX = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i

const linear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)

/** WCAG's relative luminance of a `#hex`, its alpha aside; `undefined` for anything else. */
export function luminance(color: unknown): number | undefined {
  if (typeof color !== "string" || !HEX.test(color)) return undefined
  const digits = color.slice(1)
  const short = digits.length < 6
  const [red, green, blue] = [0, 1, 2].map((at) => {
    const channel = short ? digits[at]!.repeat(2) : digits.slice(at * 2, at * 2 + 2)
    return linear(parseInt(channel, 16) / 255)
  }) as [number, number, number]
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** The color to write with on `color`: white where it reads (a contrast of 3 or more), else nearly black. */
export function ink(color: unknown): string {
  const under = luminance(color) ?? 1
  return 1.05 / (under + 0.05) >= 3 ? "#ffffff" : "#14171f"
}
