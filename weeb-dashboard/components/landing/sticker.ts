/**
 * The site's look, shared by the public pages and the panel: ink outlines, and an edge
 * underneath whatever can be picked up. No glow, no gradient fills. The colours are the tokens
 * of src/globals.css, so all of it follows the theme.
 */

/** A card: ink outline and the edge underneath. */
export const STICKER = "rounded-[20px] border-2 border-foreground bg-card shadow-ledge"

/** A card that is also a link or a button: it rises towards the pointer. */
export const STICKER_LIFT =
  "transition-[transform,box-shadow] duration-150 hover:-translate-y-[3px] hover:shadow-ledge-lift active:translate-y-[3px] active:shadow-ledge-press"

const PRESS =
  "shadow-ledge-sm transition-[transform,box-shadow] duration-150 hover:translate-y-0.5 hover:shadow-ledge-press active:translate-y-[3px] active:shadow-none disabled:pointer-events-none disabled:opacity-50"

/** The main action, to create and to save: pink. */
export const BUTTON_PRIMARY = `inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-foreground bg-primary px-5 text-base font-extrabold text-primary-foreground ${PRESS}`

export const BUTTON_SECONDARY = `inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-foreground bg-card px-5 text-base font-extrabold text-foreground ${PRESS}`

/** Copying what goes in the README: cyan. */
export const BUTTON_COPY = `inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-foreground bg-cyan-400 px-5 text-base font-extrabold text-[#14142b] ${PRESS}`

/** The same at the size of a toolbar. */
export const BUTTON_PRIMARY_SM = `inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-foreground bg-primary px-4 text-[15px] font-extrabold text-primary-foreground ${PRESS}`

export const BUTTON_COPY_SM = `inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-foreground bg-cyan-400 px-4 text-[15px] font-extrabold text-[#14142b] ${PRESS}`

export const BUTTON_SECONDARY_SM =
  "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-foreground bg-card px-3.5 text-[15px] font-bold text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-50"

/** An icon-only button: no outline until hovered, so a row of them stays quiet. */
export const BUTTON_ICON =
  "inline-flex h-11 w-11 flex-none items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"

/** A segmented control's frame and its segments. */
export const SEGMENTED = "inline-flex items-center gap-0.5 rounded-[14px] border-2 border-foreground bg-card p-0.5"
export const segment = (active: boolean) =>
  `inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-[10px] px-3 text-[14px] font-bold transition-colors ${
    active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground"
  }`

/** A small label on a card. */
export const CHIP =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-muted px-2.5 py-0.5 text-[13px] font-bold text-foreground"

/** An icon tile: solid pastel, ink outline. The pastel is the caller's (`bg-…-300`). */
export const TILE =
  "flex h-10 w-10 flex-none items-center justify-center rounded-xl border-2 border-foreground text-[#14142b]"

/** A dotted patch for a corner of a panel. Position and mask are the caller's. */
export const HALFTONE =
  "pointer-events-none absolute bg-[radial-gradient(hsl(var(--desk-dot))_1.5px,transparent_1.8px)] [background-size:12px_12px]"

/** Kicker and tile colours, by name. */
export const TONE = {
  cyan: "bg-cyan-300",
  pink: "bg-pink-300",
  amber: "bg-amber-300",
  lime: "bg-lime-300",
  violet: "bg-violet-300",
  sky: "bg-sky-300",
} as const
export type Tone = keyof typeof TONE
