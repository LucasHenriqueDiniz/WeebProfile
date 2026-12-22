/** The day each text last changed, shown at the top of its page. */
export const LEGAL_UPDATED_AT = { terms: "2026-12-22", privacy: "2026-12-22" }

export interface LegalSection {
  heading: string
  /** A string is a paragraph, a list of strings is a bulleted list. */
  body: Array<string | string[]>
}

export interface LegalText {
  title: string
  intro: string
  sections: LegalSection[]
}

/**
 * The pages say only what the code does. A change to what is stored, for how long or who
 * receives it (lib/db/schema.ts, functions/api/account, the plugins' fetchers) changes them.
 */
export interface LegalTexts {
  terms: LegalText
  privacy: LegalText
}
