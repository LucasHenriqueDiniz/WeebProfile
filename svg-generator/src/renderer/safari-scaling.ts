/**
 * Safari does not reduce every part of a card shown smaller than its size.
 *
 * An SVG in an <img> narrower than its `width` is reduced by a transform on its root. WebKit
 * applies it to the plain content of a <foreignObject>, but not to what it paints as a layer
 * of its own: anything with `position`, `overflow: hidden`, `opacity` or `transform`. Bars and
 * badges came out at full size over the text, and the card was cut at the height it had left
 * (issue #191). A README on a phone is always narrower than a card.
 *
 * Here the whole card becomes one layer that reduces itself, by the width the image is shown
 * at over its own: `100cqw` of the root is that width in an <img>, and the card's own when the
 * file is opened by itself. At its own width a card needs none of it and gets none. The
 * <foreignObject> undoes the root's transform with the inverse. WebKit ignores that one too, so
 * nothing changes today; it is what keeps the card right in a version that applies both.
 *
 * - `margin-trim` exists only in WebKit, from the version (16.4) that has `@property`. Every
 *   other browser skips the block.
 * - A number out of two lengths is `tan(atan2(a, b))`. WebKit gets it wrong with a `cqw` inside,
 *   so the registered property turns it into px first.
 * - The height in px: WebKit resolves `100%` there against the height shown, not the card's.
 * - `\3c` and `\3e` are the angle brackets, which XML does not take in a <style>.
 */
export function safariScalingCss(width: number, height: number): string {
  return `@supports (margin-trim: block) {
  @property --shown-width { syntax: "\\3c length\\3e"; inherits: true; initial-value: ${width}px; }
  #svg-main { container-type: inline-size; }
  @container not (width: ${width}px) {
    #svg-main > foreignObject { --shown-width: 100cqw; transform: scale(tan(atan2(${width}px, var(--shown-width)))); }
    #svg-main > foreignObject > div {
      height: ${height}px;
      transform: scale(tan(atan2(var(--shown-width), ${width}px)));
      transform-origin: 0 0;
    }
  }
}`
}
