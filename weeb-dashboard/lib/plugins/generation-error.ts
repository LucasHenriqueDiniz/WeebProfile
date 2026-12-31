/**
 * What to show a person when a card could not be generated.
 *
 * `svgs.last_error` and the generate endpoint carry the text of PartialPluginFailureError,
 * with the cron's code in front: `[PARTIAL_PLUGIN_FAILURE] Plugin error(s): {"lastfm":"..."}`.
 * The plugins write their messages in English, inside the generator, which does not know
 * the language of whoever will read them. The ones listed here are translated on screen.
 */

import { SECTION_NOTICES } from "./suspended"

export interface GenerationErrorLine {
  /** Null when the failure was not a plugin's (a timeout, the database). */
  plugin: string | null
  message: string
}

/**
 * Recognized by a phrase the message always has. `key` lives in `generationErrors.*`.
 * `needsEdit`: trying again gives the same answer until the card itself changes.
 */
interface KnownError {
  plugins: string[] | null
  phrase: RegExp
  key: string
  needsEdit?: true
  /** The account's key the platform refused. */
  field?: string
}

const BLOCKED_FAVORITES: KnownError = {
  plugins: ["myanimelist"],
  phrase: /\/favorites HTTP \d+ UPSTREAM_SUSPICIOUS/,
  key: "myanimelistFavorites",
  needsEdit: true,
}

const TRANSLATED: KnownError[] = [
  { plugins: ["lastfm"], phrase: /Last\.fm Pro/, key: "lastfmPro", field: "apiKey" },
  { plugins: ["github"], phrase: /401 Bad credentials/, key: "githubToken", field: "pat" },
  // It reads the GitHub plugin's token, unless the account still has one saved for it alone.
  { plugins: ["github_repo"], phrase: /401 Bad credentials/, key: "githubRepoToken", field: "pat" },
  { plugins: ["github"], phrase: /only lists who starred a repository/, key: "githubStargazers", needsEdit: true },
  // Before the general refusal, and only while MyAnimeList blocks them for good.
  ...(SECTION_NOTICES.myanimelist ? [BLOCKED_FAVORITES] : []),
  { plugins: ["myanimelist"], phrase: /refreshFailed|UPSTREAM_SUSPICIOUS/, key: "myanimelistRefused" },
  { plugins: ["myanimelist"], phrase: /PRIVATE_PROFILE/, key: "myanimelistPrivate" },
  { plugins: ["steam"], phrase: /game details of this Steam account are private/, key: "steamPrivate" },
  { plugins: null, phrase: /^The card came out empty/, key: "emptyCard" },
  { plugins: null, phrase: /^Missing required (secrets|config)/i, key: "missingFields" },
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

/** What one plugin said, in the reader's language; null when the message is not a known one. */
export function knownErrorText(plugin: string, message: string, t: (key: string) => string): string | null {
  const error = known({ plugin, message })
  return error ? t(`generationErrors.${error.key}`) : null
}

/** Whether only an edit gets the card going again, so "try again" would be bad advice. */
export function generationErrorNeedsEdit(raw: string): boolean {
  return generationErrorLines(raw).some((line) => known(line)?.needsEdit)
}

export interface RefusedKey {
  plugin: string
  field: string
  /** What to say next to the field: where to write the key needs no telling there. */
  textKey: string
}

/** The key to replace, when that is what gets the card going again. */
export function refusedKey(raw: string | null | undefined): RefusedKey | null {
  for (const line of generationErrorLines(raw ?? "")) {
    const error = known(line)
    if (!line.plugin || !error?.field) continue
    const textKey = error.phrase.source.startsWith("401") ? "wizard.editor.keyRefused" : `generationErrors.${error.key}`
    return { plugin: line.plugin, field: error.field, textKey }
  }
  return null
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
