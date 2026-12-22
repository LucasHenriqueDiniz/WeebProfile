import type { ReactNode } from "react"
import { ClerkProvider } from "@clerk/react"
import { enUS, esES, ptBR } from "@clerk/localizations"
import { useTranslation } from "react-i18next"
import type { Locale } from "@/i18n/config"

const LOCALIZATIONS: Record<Locale, typeof enUS> = { en: enUS, es: esES, pt: ptBR }

/** Clerk's forms in the language of the site. They were in Portuguese for everyone. */
export function LocalizedClerkProvider({ publishableKey, children }: { publishableKey: string; children: ReactNode }) {
  // No suspense: this sits above every boundary, and Clerk can start while the texts load.
  const { i18n } = useTranslation(undefined, { useSuspense: false })
  const language = (i18n.language ?? "en").slice(0, 2) as Locale

  return (
    <ClerkProvider publishableKey={publishableKey} afterSignOutUrl="/" localization={LOCALIZATIONS[language] ?? enUS}>
      {children}
    </ClerkProvider>
  )
}
