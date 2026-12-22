/**
 * What to show a person when a card could not be generated.
 *
 * `svgs.last_error` and the generate endpoint carry the text of PartialPluginFailureError,
 * with the cron's code in front: `[PARTIAL_PLUGIN_FAILURE] Plugin error(s): {"lastfm":"..."}`.
 * The plugins write their messages in English, inside the generator, which does not know
 * the language of whoever will read them. The ones listed here are translated on screen.
 */

export interface GenerationErrorLine {
  /** Null when the failure was not a plugin's (a timeout, the database). */
  plugin: string | null
  message: string
}

/** Recognized by a phrase the plugin's message always has. `key` lives in `generationErrors.*`. */
const TRANSLATED = [{ plugin: "lastfm", phrase: "Last.fm Pro", key: "lastfmPro" }]

const PLUGIN_ERRORS = /Plugin error\(s\): (\{.*\})/s
const CODE_PREFIX = /^\[[A-Z_]+\]\s*/

function pluginErrors(raw: string): Array<[string, string]> | null {
  try {
    const parsed: unknown = JSON.parse(PLUGIN_ERRORS.exec(raw)?.[1] ?? "")
    if (!parsed || typeof parsed !== "object") return null
    return Object.entries(parsed).map(([plugin, message]) => [plugin, String(message)])
  } catch {
    return null
  }
}

/** One line per plugin that failed, or the whole text when it is not a plugin failure. */
export function generationErrorLines(raw: string): GenerationErrorLine[] {
  const errors = pluginErrors(raw)
  if (!errors || errors.length === 0) return [{ plugin: null, message: raw.replace(CODE_PREFIX, "") }]
  return errors.map(([plugin, message]) => ({ plugin, message }))
}

/**
 * The same as text, in the reader's language where the message is known. Each line starts
 * with the plugin's name: "API request failed: Forbidden" does not say whose key to look at.
 * `t` is i18next's, from the root of the translations.
 */
export function generationErrorText(raw: string, t: (key: string, options?: { defaultValue: string }) => string) {
  return generationErrorLines(raw)
    .map(({ plugin, message }) => {
      if (!plugin) return message
      const known = TRANSLATED.find((entry) => entry.plugin === plugin && message.includes(entry.phrase))
      const name = t(`plugins.${plugin}.displayName`, { defaultValue: plugin })
      return `${name}: ${known ? t(`generationErrors.${known.key}`) : message}`
    })
    .join("\n")
}
