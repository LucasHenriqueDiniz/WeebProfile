import type { ReactNode } from "react"
import { ClerkProvider } from "@clerk/react"
import { enUS, esES, ptBR } from "@clerk/localizations"
import { useTranslation } from "react-i18next"
import type { Locale } from "@/i18n/config"

interface OwnTexts {
  choosePassword?: string
  goodPassword: string
  /** Comes before "8 or more characters". */
  passwordNeeds: string
  /** By Clerk's code for the error. One line each: that is the room kept for them under a field. */
  errors: Record<string, string>
}

/**
 * What the package lacks or says badly. A code that expired and too many tries are not in it at all, so
 * they came in English for everyone. Clerk refuses throwaway e-mail addresses at sign-up
 * (`not_allowed_access`), and that is the only refusal turned on there: the package's text for it lists
 * causes that do not apply.
 */
const withOwnTexts = (
  texts: typeof enUS,
  { choosePassword, goodPassword, passwordNeeds, errors }: OwnTexts
): typeof enUS => ({
  ...texts,
  // With two of them Clerk puts only the name on each. They have a line of their own here.
  socialButtonsBlockButtonManyInView: texts.socialButtonsBlockButton,
  ...(choosePassword && { formFieldInputPlaceholder__signUpPassword: choosePassword }),
  unstable__errors: {
    ...texts.unstable__errors,
    ...errors,
    passwordComplexity: { ...texts.unstable__errors?.passwordComplexity, sentencePrefix: passwordNeeds },
    zxcvbn: { ...texts.unstable__errors?.zxcvbn, goodPassword },
  },
})

const LOCALIZATIONS: Record<Locale, typeof enUS> = {
  en: withOwnTexts(enUS, {
    goodPassword: "This password works.",
    passwordNeeds: "Use",
    errors: {
      not_allowed_access: "Temporary emails are not accepted here.",
      form_identifier_not_found: "No account uses this email.",
      form_identifier_exists__email_address: "This email has an account. Use Sign in.",
      form_param_format_invalid__email_address: "This email does not look complete.",
      form_param_format_invalid__identifier: "This email does not look complete.",
      form_param_nil: "This is missing.",
      form_password_incorrect: "Wrong password. Try again.",
      form_password_length_too_short: "Use 8 characters or more.",
      form_password_pwned: "This password has leaked. Choose another.",
      form_code_incorrect: "Wrong code. Check the email.",
      verification_expired: "The code expired. Ask for a new one.",
      verification_failed: "Too many tries. Ask for a new code.",
      too_many_requests: "Too many tries. Wait a minute.",
    },
  }),
  es: withOwnTexts(esES, {
    choosePassword: "Crea una contraseña",
    goodPassword: "Esta contraseña sirve.",
    passwordNeeds: "Usa",
    errors: {
      not_allowed_access: "Aquí no se aceptan correos temporales.",
      form_identifier_not_found: "Ninguna cuenta usa este correo.",
      form_identifier_exists__email_address: "Este correo ya tiene cuenta. Usa Entrar.",
      form_param_format_invalid__email_address: "Este correo no parece completo.",
      form_param_format_invalid__identifier: "Este correo no parece completo.",
      form_param_nil: "Falta completar.",
      form_password_incorrect: "Contraseña incorrecta. Prueba otra vez.",
      form_password_length_too_short: "Usa 8 caracteres o más.",
      form_password_pwned: "Esta contraseña se filtró. Crea otra.",
      form_code_incorrect: "Código incorrecto. Revisa el correo.",
      verification_expired: "El código caducó. Pide otro.",
      verification_failed: "Demasiados intentos. Pide otro código.",
      too_many_requests: "Demasiados intentos. Espera un minuto.",
    },
  }),
  pt: withOwnTexts(ptBR, {
    choosePassword: "Crie uma senha",
    goodPassword: "Essa senha serve.",
    passwordNeeds: "Use",
    errors: {
      not_allowed_access: "Não aceitamos e-mail temporário.",
      form_identifier_not_found: "Nenhuma conta usa esse e-mail.",
      form_identifier_exists__email_address: "Esse e-mail já tem conta. Vá em Entrar.",
      form_param_format_invalid__email_address: "Esse e-mail não parece completo.",
      form_param_format_invalid__identifier: "Esse e-mail não parece completo.",
      form_param_nil: "Falta preencher.",
      form_password_incorrect: "Senha errada. Tente de novo.",
      form_password_length_too_short: "Use 8 caracteres ou mais.",
      form_password_pwned: "Essa senha já vazou. Crie outra.",
      form_code_incorrect: "Código errado. Confira o e-mail.",
      verification_expired: "O código venceu. Peça outro.",
      verification_failed: "Tentativas demais. Peça outro código.",
      too_many_requests: "Tentativas demais. Espere um minuto.",
    },
  }),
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
