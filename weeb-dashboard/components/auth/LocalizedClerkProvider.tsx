import type { ReactNode } from "react"
import { ClerkProvider } from "@clerk/react"
import { enUS, esES, ptBR } from "@clerk/localizations"
import { useTranslation } from "react-i18next"
import type { Locale } from "@/i18n/config"

/**
 * What the package lacks or says badly. Clerk refuses throwaway e-mail addresses at sign-up, and that
 * is the only refusal turned on there: the package's text for it lists causes that do not apply.
 */
const withOwnTexts = (texts: typeof enUS, throwawayEmail: string, choosePassword?: string): typeof enUS => ({
  ...texts,
  // With two of them Clerk puts only the name on each. They have a line of their own here.
  socialButtonsBlockButtonManyInView: texts.socialButtonsBlockButton,
  ...(choosePassword && { formFieldInputPlaceholder__signUpPassword: choosePassword }),
  unstable__errors: { ...texts.unstable__errors, not_allowed_access: throwawayEmail },
})

const LOCALIZATIONS: Record<Locale, typeof enUS> = {
  en: withOwnTexts(enUS, "Temporary email addresses are not accepted here. Use another email."),
  es: withOwnTexts(esES, "Aquí no se aceptan correos temporales. Usa otro correo.", "Crea una contraseña"),
  pt: withOwnTexts(ptBR, "Não aceitamos e-mail temporário. Use outro e-mail.", "Crie uma senha"),
}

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
