/**
 * A copy of a config with each image uploaded through the wizard blanked out.
 *
 * An upload is kept inside the card's config as a data URI (weeb-plugins'
 * utils/image-data-uri.ts): up to 80 KB for each of a card's 12 websites, over 1 MB in
 * one card. Only the wizard and the generator need them, so a list of cards goes
 * without, both over the network and in the browser's storage, which holds about 5 MB.
 * Never save the result back: the card would lose its images.
 */
export function withoutUploadedImages<T>(config: T): T {
  if (typeof config === "string") return (config.startsWith("data:") ? "" : config) as T
  if (Array.isArray(config)) return config.map(withoutUploadedImages) as T
  if (typeof config === "object" && config !== null) {
    return Object.fromEntries(Object.entries(config).map(([key, value]) => [key, withoutUploadedImages(value)])) as T
  }
  return config
}
