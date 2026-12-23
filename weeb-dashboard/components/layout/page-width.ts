/**
 * Content width for the signed-in pages: one source, for the heading and what is under it, so
 * the two cannot drift apart. Centred, like the bar over them.
 */

/** `app` lists and grids · `narrow` forms and reading. */
export type ContentWidth = "app" | "narrow"

const MAX_WIDTH: Record<ContentWidth, string> = {
  app: "max-w-[1400px]",
  // A wide form is a bad form: lines too long to read and labels far from their fields.
  narrow: "max-w-3xl",
}

export const contentContainer = (width: ContentWidth = "app"): string =>
  `mx-auto w-full ${MAX_WIDTH[width]} px-4 md:px-6 lg:px-8`
