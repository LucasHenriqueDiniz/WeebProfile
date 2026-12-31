/**
 * A copy of a config with what is large in it blanked out: each image uploaded through the
 * wizard and each drawing of a Custom section.
 *
 * An upload is kept inside the card's config as a data URI (weeb-plugins'
 * utils/image-data-uri.ts): up to 80 KB for each of a card's 12 websites, over 1 MB in one
 * card. A drawing (`custom_svg`, `custom_svg_narrow`) is up to 250 000 characters. Only the
 * wizard and the generator need them, so a list of cards or of templates goes without, both
 * over the network and in the browser's storage, which holds about 5 MB.
 * Never save the result back: the card would lose its images and drawings.
 */
export function withoutLargeContent<T>(config: T): T {
  if (typeof config === "string") return (config.startsWith("data:") ? "" : config) as T
  if (Array.isArray(config)) return config.map(withoutLargeContent) as T
  if (typeof config === "object" && config !== null) {
    return Object.fromEntries(
      Object.entries(config).map(([key, value]) => [
        key,
        (key === "custom_svg" || key === "custom_svg_narrow") && typeof value === "string"
          ? ""
          : withoutLargeContent(value),
      ])
    ) as T
  }
  return config
}
