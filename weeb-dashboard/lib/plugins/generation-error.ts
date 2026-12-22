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

/**
 * Recognized by a phrase the message always has. `key` lives in `generationErrors.*`.
 * `needsEdit`: trying again gives the same answer until the card itself changes.
 */
const TRANSLATED: Array<{ plugins: string[] | null; phrase: RegExp; key: string; needsEdit?: true }> = [
  { plugins: ["lastfm"], phrase: /Last\.fm Pro/, key: "lastfmPro" },
  { plugins: ["github", "github_repo"], phrase: /401 Bad credentials/, key: "githubToken" },
  // Before the general refusal: only the favorites have no other source (lib/plugins/suspended.ts).
  {
    plugins: ["myanimelist"],
    phrase: /\/favorites HTTP \d+ UPSTREAM_SUSPICIOUS/,
    key: "myanimelistFavorites",
    needsEdit: true,
  },
  { plugins: ["myanimelist"], phrase: /refreshFailed|UPSTREAM_SUSPICIOUS/, key: "myanimelistRefused" },
  { plugins: ["steam"], phrase: /game details of this Steam account are private/, key: "steamPrivate" },
  { plugins: null, phrase: /^The card came out empty/, key: "emptyCard" },
  { plugins: null, phrase: /^Missing required (secrets|config)/i, key: "missingFields", needsEdit: true },
]

const PLUGIN_ERRORS = /Plugin error\(s\): (\{.*\})/s
const CODE_PREFIX = /^\[[A-Z0-9_]+\]\s*/
/** What the cron adds for whoever reads the database (functions/api/cron/generate-svgs.ts). */
const DETAILS = / \| Details: .*$/s

function pluginErrors(raw: string): Array<[string, string]> | null {
  try {
    const parsed: unknown = JSON.parse(PLUGIN_ERRORS.exec(raw.replace(DETAILS, ""))?.[1] ?? "")
    if (!parsed || typeof parsed !== "object") return null
    return Object.entries(parsed).map(([plugin, message]) => [plugin, String(message)])
  } catch {
    return null
  }
}

/** One line per plugin that failed, or the whole text when it is not a plugin failure. */
export function generationErrorLines(raw: string): GenerationErrorLine[] {
  const errors = pluginErrors(raw)
  if (!errors || errors.length === 0)
    return [{ plugin: null, message: raw.replace(DETAILS, "").replace(CODE_PREFIX, "") }]
  return errors.map(([plugin, message]) => ({ plugin, message }))
}

const known = ({ plugin, message }: GenerationErrorLine) =>
  TRANSLATED.find(
    ({ plugins, phrase }) => (plugin ? plugins?.includes(plugin) : plugins === null) && phrase.test(message)
  )

/** Whether only an edit gets the card going again, so "try again" would be bad advice. */
export function generationErrorNeedsEdit(raw: string): boolean {
  return generationErrorLines(raw).some((line) => known(line)?.needsEdit)
}

/**
 * The same as text, in the reader's language where the message is known. Each line starts
 * with the plugin's name: "API request failed: Forbidden" does not say whose key to look at.
 * `t` is i18next's, from the root of the translations.
 */
export function generationErrorText(raw: string, t: (key: string, options?: { defaultValue: string }) => string) {
  return generationErrorLines(raw)
    .map((line) => {
      const { plugin, message } = line
      const key = known(line)?.key
      const text = key ? t(`generationErrors.${key}`) : message
      return plugin ? `${t(`plugins.${plugin}.displayName`, { defaultValue: plugin })}: ${text}` : text
    })
    .join("\n")
}
