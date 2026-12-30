/** Allow lists: what is not here does not come out of the filter. */

const words = (list: string) => list.trim().split(/\s+/)
const set = (...lists: string[]) => new Set(lists.flatMap(words))

export const ELEMENTS = set(
  `svg g defs symbol use path rect circle ellipse line polyline polygon text tspan textPath image
   linearGradient radialGradient stop clipPath mask pattern marker filter style
   animate animateTransform animateMotion mpath set
   feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting
   feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR
   feGaussianBlur feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting
   feSpotLight feTile feTurbulence`
)

/** Not drawn themselves, but their children are. */
export const OPENED_ELEMENTS = set("a switch")
/** Say something about the drawing: dropped without a word from a card, kept in the stored text. */
export const NOTE_ELEMENTS = set("title desc")
export const EDITOR_PREFIXES = set("sodipodi inkscape rdf cc dc bx sketch serif")
export const ANIMATION_ELEMENTS = set("animate animateTransform animateMotion set")
/** Elements whose content is text on screen. */
export const TEXT_ELEMENTS = set("text tspan textPath")
/** Elements that may point to another one with `href`. */
export const LOCAL_HREF_ELEMENTS = set(
  "use linearGradient radialGradient pattern textPath mpath animate animateTransform animateMotion set filter"
)
/** `href` on these draws a copy of the target. */
export const COPYING_ELEMENTS = set("use linearGradient radialGradient pattern filter")
export const SHAPE_ELEMENTS = set("path rect circle ellipse line polyline polygon text tspan textPath image")

const GEOMETRY = `x y x1 y1 x2 y2 cx cy r rx ry fx fy fr width height d points dx dy rotate textLength
  lengthAdjust startOffset pathLength transform viewBox offset gradientTransform patternTransform
  refX refY markerWidth markerHeight orient`

const FILTER_PARAMETERS = `in in2 result mode type values tableValues slope intercept amplitude exponent
  k1 k2 k3 k4 operator order kernelMatrix divisor bias targetX targetY edgeMode preserveAlpha
  kernelUnitLength surfaceScale diffuseConstant specularConstant specularExponent scale
  xChannelSelector yChannelSelector azimuth elevation z pointsAtX pointsAtY pointsAtZ
  limitingConeAngle stdDeviation radius baseFrequency numOctaves seed stitchTiles`

const PRESENTATION = `alignment-baseline baseline-shift clip-path clip-rule color color-interpolation
  color-interpolation-filters color-rendering direction display dominant-baseline fill fill-opacity
  fill-rule filter flood-color flood-opacity font-family font-size font-size-adjust font-stretch
  font-style font-variant font-weight glyph-orientation-horizontal glyph-orientation-vertical
  image-rendering letter-spacing lighting-color marker marker-end marker-mid marker-start mask
  mask-type opacity paint-order pointer-events shape-rendering stop-color stop-opacity stroke
  stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity
  stroke-width text-anchor text-decoration text-rendering transform-origin unicode-bidi vector-effect
  visibility word-spacing writing-mode`

export const ATTRIBUTES = set(
  GEOMETRY,
  FILTER_PARAMETERS,
  PRESENTATION,
  `id class style xml:space media
   preserveAspectRatio method spacing side path gradientUnits spreadMethod patternUnits
   patternContentUnits clipPathUnits maskUnits maskContentUnits markerUnits filterUnits primitiveUnits
   attributeName attributeType begin dur end min max restart repeatCount repeatDur calcMode keyTimes
   keySplines keyPoints from to by additive accumulate origin`
)

export const ANIMATABLE = set(GEOMETRY, FILTER_PARAMETERS, PRESENTATION, "preserveAspectRatio")
// Capped where it is written: an animation must not lift the cap
ANIMATABLE.delete("numOctaves")

/** Attributes whose value may name a paint server, a mask or a color: read as CSS. */
export const CSS_VALUE_ATTRIBUTES = set(
  `fill stroke clip-path mask filter marker marker-start marker-mid marker-end
   color stop-color flood-color lighting-color`
)
export const ANIMATION_VALUES = set("from to by values")

export const CSS_PROPERTIES = set(
  PRESENTATION,
  `x y width height cx cy r rx ry d translate rotate scale opacity visibility display filter clip-path
   mix-blend-mode isolation will-change background background-color background-image border-radius
   line-height white-space transform-box`
)
/** Families of properties: `font-…`, `animation-…` and so on. */
export const CSS_PROPERTY_FAMILY = /^(?:font|text|transform|offset|animation|transition|mask)(?:-[a-z]+)*$/

export const CSS_FUNCTIONS = set(
  `var calc min max clamp sin cos tan sqrt pow abs round mod
   rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix light-dark
   matrix matrix3d perspective rotate rotate3d rotatex rotatey rotatez scale scale3d scalex scaley scalez
   skew skewx skewy translate translate3d translatex translatey translatez
   cubic-bezier steps linear
   blur brightness contrast drop-shadow grayscale hue-rotate invert opacity saturate sepia
   circle ellipse polygon inset path rect xywh
   linear-gradient radial-gradient conic-gradient
   repeating-linear-gradient repeating-radial-gradient repeating-conic-gradient`
)

export const PSEUDO_CLASSES = set(
  `hover focus active link visited first-child last-child only-child first-of-type last-of-type
   only-of-type empty`
)
export const SELECTOR_PSEUDO_FUNCTIONS = set("not is where has")
export const NTH_PSEUDO_FUNCTIONS = set("nth-child nth-last-child nth-of-type nth-last-of-type")
