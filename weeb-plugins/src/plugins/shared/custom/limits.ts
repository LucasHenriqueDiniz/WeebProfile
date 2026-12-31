/** Caps of a custom drawing. The measured numbers come from 419 real drawings: at most 510 elements, 554 counting references. */

/** Stored text. The largest drawing with embedded art is about 100 000 characters. */
export const MAX_TEMPLATE_CHARS = 250_000
/** More than this is not a form anyone fills in. */
export const MAX_FIELDS = 40
/** All iterations of all blocks, nested ones included. */
export const MAX_REPEATS = 2_000
/** Filled markup without raster images: what the browser has to parse as shapes. */
export const MAX_FILLED_CHARS = 500_000
/** Filled markup with its images: the card is stored and served whole. */
export const MAX_FILLED_CHARS_WITH_IMAGES = 3_000_000
/** Template nodes run: stops loops that write nothing. */
export const MAX_FILL_STEPS = 500_000
/** Characters of values read, images included: stops loops that read a large value and throw it away. */
export const MAX_READ_CHARS = 12_000_000
/** Nesting of elements and of blocks: everything that recurses is bounded by it. */
export const MAX_DEPTH = 64
export const MAX_ELEMENTS = 5_000
/** Elements to paint, counting every reference as a copy: a few nested `use` or patterns freeze a browser. */
export const MAX_SHAPES = 30_000
/** Stylesheet rules tried against elements while counting shapes. */
export const MAX_RULE_MATCHES = 2_000_000
/** One expression is a formula, not a program; it also bounds the depth of its parser. */
export const MAX_EXPRESSION_CHARS = 200
/** A text field is a title or a label. */
export const MAX_TEXT_FIELD_CHARS = 200
/** `width()` measures a label; a longer text never fits a card. */
export const MAX_MEASURED_CHARS = 1_000
/** Height over width: a card section, not a whole page. */
export const MAX_ASPECT = 5
/** Turbulence cost grows with each octave; past 8 nothing visible changes. */
export const MAX_OCTAVES = 8
/** `@media` inside `@supports` inside… */
export const MAX_CSS_NESTING = 4
/** Parentheses, brackets and braces inside each other in CSS. */
export const MAX_CSS_DEPTH = 32
/**
 * Items `checkDrawing` supposes a list has, whatever limit asks for more. A low guess: the real ones
 * are counted when it is drawn, and to refuse here what the person just saw drawn is worse than to
 * let one more pass.
 */
export const ESTIMATED_LIST_ITEMS = 10
/** The lists every account has whole, which need no guess. */
export const YEAR_LISTS: ReadonlyMap<string, number> = new Map([
  ["days", 366],
  ["weeks", 53],
  ["months", 12],
])
/** Entries of the list of what was removed: it is read by a person. */
export const MAX_REMOVED_PARTS = 100
