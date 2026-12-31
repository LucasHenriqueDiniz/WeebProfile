/**
 * The plugin's own motion, on top of the card's: the art drifts and the emblem floats.
 * The classes are only there while animations are on, and at rest each picture is where
 * its animation starts.
 */

export const LEAGUE_OF_LEGENDS_CSS = `
@media (prefers-reduced-motion: no-preference) {
  #svg-main .weeb-anim .lol-pan {
    animation: lol-pan 14s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
  }
  #svg-main .weeb-anim .lol-float {
    animation: lol-float 3.2s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
  }
}
@keyframes lol-pan {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-22px);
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
