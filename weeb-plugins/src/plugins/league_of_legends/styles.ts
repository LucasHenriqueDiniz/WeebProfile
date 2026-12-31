/**
 * The plugin's own motion, on top of the card's: the art draws closer and the emblem floats.
 * It grows instead of sliding: a picture that slides showed the panel at the edge it left.
 * It grows from its bottom edge, where the panel's color covers it.
 * The classes are only there while animations are on, and at rest each picture is where
 * its animation starts.
 */

export const LEAGUE_OF_LEGENDS_CSS = `
@media (prefers-reduced-motion: no-preference) {
  #svg-main .weeb-anim .lol-zoom {
    transform-origin: 50% 100%;
    animation: lol-zoom 14s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
  }
  #svg-main .weeb-anim .lol-float {
    animation: lol-float 3.2s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
  }
}
@keyframes lol-zoom {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(1.09);
  }
}
@keyframes lol-float {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(-7px);
  }
}
`
