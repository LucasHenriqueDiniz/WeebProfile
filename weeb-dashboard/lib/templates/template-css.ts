/** CSS escapes: up to six hex digits with one optional space after, or a backslash before any other character. */
const ESCAPE = /\\(?:([0-9a-f]{1,6})(?:\r\n|[ \t\r\n\f])?|([\s\S]))/gi

function withoutEscapes(css: string): string {
  return css.replace(ESCAPE, (_match, hex: string | undefined, char: string | undefined) => {
    if (hex === undefined) return char!
    const code = parseInt(hex, 16)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "\uFFFD"
  })
}

// What each url() points at, read ahead instead of consumed, so one inside another is seen too.
const URL_TARGET = /url\((?=\s*["']?\s*([^\s"')]*))/gi
// These take an address with no url() around it.
const OTHER_LOADERS = /@import|(?:image-set|image|src)\(/i

/**
 * A template's CSS when it is whole by itself, null when any of it has to be fetched.
 *
 * A template is shown to people who did not write it, and the card it becomes is an
 * image in a README, where a browser fetches nothing: an @import or a url() that is not
 * a data URI or a #fragment never shows up there. So such CSS stays with its author.
 * It errs on the side of null (a url() in a comment counts), and it does not try to cut
 * only the offending rule, which would take a CSS parser to do safely.
 */
export function selfContainedCss(css: string | null | undefined): string | null {
  if (!css) return null
  const plain = withoutEscapes(css)
  if (OTHER_LOADERS.test(plain)) return null
  for (const [, target] of plain.matchAll(URL_TARGET)) {
    if (target && !/^(?:data:|#)/i.test(target)) return null
  }
  return css
}
