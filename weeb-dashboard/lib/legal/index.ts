import type { Locale } from "@/i18n/config"
import { en } from "./en"
import { es } from "./es"
import { pt } from "./pt"
import type { LegalTexts } from "./types"

/**
 * The terms and the privacy policy. Apart from translation.json because every page loads that
 * file whole, and these are long and read by few.
 */
export const LEGAL_TEXTS: Record<Locale, LegalTexts> = { en, es, pt }

export { LEGAL_UPDATED_AT, type LegalText } from "./types"
