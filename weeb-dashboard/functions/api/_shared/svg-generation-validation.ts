/**
 * Shared publish-gate for SVG generation, used by both the cron job
 * (functions/api/cron/generate-svgs.ts) and the manual regenerate endpoint
 * (functions/api/svgs/[id]/generate.ts). A plugin can fail internally (e.g. an
 * upstream API outage) while the overall HTTP call to svg-generator still
 * succeeds -- the generator renders a <PluginError> box for that section
 * instead of throwing. That's a degraded result, not a fresh valid SVG:
 * publishing it would silently replace a previously-working card with one
 * showing a broken section, whether the trigger was the cron or a user click.
 */
export class PartialPluginFailureError extends Error {
  code = "PARTIAL_PLUGIN_FAILURE"
  constructor(public pluginErrors: Record<string, string>) {
    super(`Plugin error(s): ${JSON.stringify(pluginErrors)}`)
    this.name = "PartialPluginFailureError"
  }
}

/**
 * A card none of whose sections drew anything: the generator adds up their heights and gets
 * zero. In a README that is an invisible image, so it must not replace one that shows something.
 */
export class EmptyCardError extends Error {
  code = "EMPTY_CARD"
  constructor() {
    super("The card came out empty: none of its sections had anything to show.")
    this.name = "EmptyCardError"
  }
}

/** Only the root element: the icons inside a card are `<svg>` too. */
function hasZeroHeight(svg: unknown): boolean {
  const root = typeof svg === "string" ? svg.match(/<svg\b[^>]*>/)?.[0] : undefined
  return root !== undefined && /\sheight="0"/.test(root)
}

/**
 * Throws if the svg-generator response reports any plugin error, or drew nothing at
 * all. Callers must call this before saving to R2 / updating the DB row to
 * "completed" -- on throw, the existing storagePath/storageUrl/status for that SVG
 * must be left untouched so the previously-published version keeps serving.
 */
export function assertGenerationSucceeded(result: {
  hasErrors?: boolean
  pluginErrors?: Record<string, string>
  svg?: unknown
}): void {
  if (result.hasErrors && result.pluginErrors && Object.keys(result.pluginErrors).length > 0) {
    throw new PartialPluginFailureError(result.pluginErrors)
  }
  if (hasZeroHeight(result.svg)) throw new EmptyCardError()
}
