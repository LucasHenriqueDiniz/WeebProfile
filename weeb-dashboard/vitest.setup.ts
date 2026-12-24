/** What jsdom does not have and the pages call as they open. */
if (typeof window !== "undefined") {
  Element.prototype.scrollIntoView ??= () => {}
  // The theme store asks for the system's theme as it loads.
  window.matchMedia ??= ((media: string) => ({
    media,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}
