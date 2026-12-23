/**
 * Content width for the signed-in pages: one source, for the heading and what is under it, so
 * the two cannot drift apart. Centred, like the bar over them.
 */

/** `app` lists and grids · `pair` two columns of panels to read. */
export type ContentWidth = "app" | "pair"

const MAX_WIDTH: Record<ContentWidth, string> = {
  app: "max-w-[1400px]",
  // Wider than this, a row's name and its button are too far apart to read as one.
  pair: "max-w-[1140px]",
}

export const contentContainer = (width: ContentWidth = "app"): string =>
  `mx-auto w-full ${MAX_WIDTH[width]} px-4 md:px-6 lg:px-8`
