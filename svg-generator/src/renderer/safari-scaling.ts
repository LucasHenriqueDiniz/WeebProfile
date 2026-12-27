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
 * at over its own: inside an <img>, `100vw` is that width. The <foreignObject> undoes the
 * root's transform with the inverse. WebKit ignores that one too, so nothing changes today; it
 * is what keeps a reduced card right in a version that applies both. An enlarged one would be cut
 * at its own size there, and need `overflow: visible` on the <foreignObject>.
 *
 * - The file opened by itself has the window for `100vw`, and no root transform to make up for.
 *   An image keeps the card's proportion, give or take a rounded pixel, and a window hardly ever
 *   has it: that is how the rule tells them apart.
 * - The width came from `100cqw` of a `container-type` on the root until 26/12/2026. That takes
 *   the size of the file away from the <img>, and WebKit showed every card with no height in the
 *   README as 2:1, cut at the bottom (issue #221). A container on the <foreignObject> gives the
 *   size back, but its width is always the card's own, so nothing is reduced.
 * - At its own width a card needs none of it, but gets it, at a scale of 1: when a condition on
 *   the width turned it off there, WebKit left most cards blank.
 * - `margin-trim` came to WebKit in the version (16.4) that has `@property`. It is a standard, and
 *   Chrome has it since 155: the rule ran there and cut every enlarged card (issue #199).
 *   `-webkit-nbsp-mode` is what keeps the rule in WebKit. It never was a standard, and no other
 *   browser has it (checked on 27/12/2026 in Chrome 151 to 162 and in Firefox 153).
 * - A number out of two lengths is `tan(atan2(a, b))`. WebKit gets it wrong with a `vw` inside,
 *   so the registered property turns it into px first.
 * - The height in px: WebKit resolves `100%` there against the height shown, not the card's.
 * - `\3c` and `\3e` are the angle brackets, which XML does not take in a <style>.
 */
export function safariScalingCss(width: number, height: number): string {
  // A pixel of the height of a low card, shown on a phone, is more than 3% of it.
  const slack = Math.max(3, Math.ceil((100 * width) / (height * 250)))
  const shape = (percent: number): string => `${Math.round(width * percent)}/${Math.round(height * 100)}`
  return `@supports (margin-trim: block) and (-webkit-nbsp-mode: space) {
  @property --shown-width { syntax: "\\3c length\\3e"; inherits: true; initial-value: ${width}px; }
  @media (min-aspect-ratio: ${shape(100 - slack)}) and (max-aspect-ratio: ${shape(100 + slack)}) {
    #svg-main > foreignObject { --shown-width: 100vw; transform: scale(tan(atan2(${width}px, var(--shown-width)))); }
    #svg-main > foreignObject > div {
      height: ${height}px;
      transform: scale(tan(atan2(var(--shown-width), ${width}px)));
      transform-origin: 0 0;
    }
  }
}`
}
