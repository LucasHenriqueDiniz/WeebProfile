// @vitest-environment jsdom
import { act, type ReactElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import i18n from "i18next"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setUpEnglish } from "@/lib/test-i18n"
import { LocalizedClerkProvider } from "@/components/auth/LocalizedClerkProvider"
import { UnlockKeyDialog } from "@/components/wizard/UnlockKeyDialog"
import { SecretInput } from "@/components/wizard/SecretInput"
import LoginPage from "./login"
import SignupPage from "./signup"

/** Signing in, signing up and saving a plugin key were in Portuguese for every visitor. */

const { localizations, auth } = vi.hoisted(() => ({
  localizations: [] as Array<{
    locale: string
    formFieldInputPlaceholder__signUpPassword: string
    unstable__errors: Record<string, string>
  }>,
  auth: { user: null, loading: false, authUnavailable: false },
}))

vi.mock("@clerk/react", () => ({
  ClerkProvider: ({
    localization,
    children,
  }: {
    localization: (typeof localizations)[0]
    children: React.ReactNode
  }) => {
    localizations.push(localization)
    return children
  },
  ClerkLoaded: () => null,
  ClerkLoading: () => null,
  SignIn: () => null,
  SignUp: () => null,
}))
// Cards that move, and nothing to read.
vi.mock("@/components/auth/CardWall", () => ({ CardWall: () => null }))
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth, seemsSignedIn: () => false }))
vi.mock("@/src/compat/next-navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, target, children }: { href: string; target?: string; children: React.ReactNode }) => (
    <a href={href} target={target}>
      {children}
    </a>
  ),
  usePathname: () => "/login",
  useRouter: () => ({ push: vi.fn() }),
}))

let root: Root
let page: HTMLElement

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test")
  await setUpEnglish()
  localizations.length = 0
  auth.authUnavailable = false
  page = document.body.appendChild(document.createElement("div"))
  root = createRoot(page)
})
afterEach(async () => {
  await act(async () => root.unmount())
  page.remove()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const show = (element: ReactElement) => act(async () => root.render(element))
const speak = (language: string) => act(async () => void (await i18n.changeLanguage(language)))
const noop = async () => {}

/** Text and accessible names, dialogs included: those are drawn outside the page's element. */
const shown = () =>
  [
    document.body.textContent,
    ...[...document.body.querySelectorAll("[aria-label], [placeholder]")].flatMap((element) => [
      element.getAttribute("aria-label"),
      element.getAttribute("placeholder"),
    ]),
  ].join(" | ")

const secret = (props: Partial<React.ComponentProps<typeof SecretInput>>) => (
  <SecretInput
    label="Token"
    realValue=""
    exists={false}
    onChange={() => {}}
    onSave={noop}
    onUnlock={() => {}}
    unlocked={false}
    saving={false}
    saved={false}
    helpUrl="https://github.com/settings/tokens"
    {...props}
  />
)
const unlockDialog = (
  <UnlockKeyDialog
    unlockDialog={{ plugin: "github", key: "pat" }}
    setUnlockDialog={() => {}}
    confirmUnlock={() => {}}
  />
)

describe("the visitor's language", () => {
  it.each([
    ["sign-in", <LoginPage key="page" />, "Good to see you", "Qué bueno verte", "Que bom te ver"],
    ["sign-up", <SignupPage key="page" />, "Create your account", "Crea tu cuenta", "Crie sua conta"],
    ["the unlock dialog", unlockDialog, "Unlock this setting", "Desbloquear y cambiar", "Desbloquear e alterar"],
    ["an empty key", secret({}), "Enter Token | Save Token", "Guardar Token", "Salvar Token"],
    ["a saved key", secret({ exists: true }), "Help with Token", "Ayuda con Token", "Ajuda com Token"],
  ])("%s follows it, and changes with it", async (_, element, english, spanish, portuguese) => {
    await show(element)
    expect(shown()).toContain(english)
    await speak("es")
    expect(shown()).toContain(spanish)
    await speak("pt")
    expect(shown()).toContain(portuguese)
  })

  it("draws no Portuguese in English", async () => {
    await show(
      <>
        <LoginPage />
        <SignupPage />
        {unlockDialog}
        {secret({})}
        {secret({ exists: true, updatedAt: "2026-12-10T12:00:00.000Z" })}
      </>
    )
    expect(shown()).not.toMatch(/[ãõçáéíóú]|\b(Voltar|Entrar|Salvar|Editar|Cancelar|Digite|Ajuda|conta)\b/i)
  })

  it.each([
    ["sign-in", <LoginPage key="page" />, "Sign-in unavailable"],
    ["sign-up", <SignupPage key="page" />, "Sign-up unavailable"],
  ])("says why the %s form does not load when Clerk is blocked", async (_, element, title) => {
    auth.authUnavailable = true
    await show(element)
    expect(shown()).toContain(title)
    expect(shown()).toContain("ad blocker")
  })

  it.each([
    ["sign-in", <LoginPage key="page" />],
    ["sign-up", <SignupPage key="page" />],
  ])("links the terms and the privacy policy from %s", async (_, element) => {
    await show(element)
    // In a new tab: going there in this one would empty the form.
    expect(page.querySelector('a[href="/terms"][target="_blank"]')?.textContent).toBe("terms of service")
    expect(page.querySelector('a[href="/privacy"][target="_blank"]')?.textContent).toBe("privacy policy")
  })

  it("gives Clerk's own forms the same language", async () => {
    await show(<LocalizedClerkProvider publishableKey="pk_test">{null}</LocalizedClerkProvider>)
    expect(localizations.at(-1)?.locale).toBe("en-US")
    expect(localizations.at(-1)?.unstable__errors.not_allowed_access).toMatch(/^Temporary email/)
    await speak("es")
    expect(localizations.at(-1)?.locale).toBe("es-ES")
    expect(localizations.at(-1)?.formFieldInputPlaceholder__signUpPassword).toBe("Crea una contraseña")
    await speak("pt")
    expect(localizations.at(-1)?.locale).toBe("pt-BR")
    expect(localizations.at(-1)?.formFieldInputPlaceholder__signUpPassword).toBe("Crie uma senha")
    expect(localizations.at(-1)?.unstable__errors.not_allowed_access).toMatch(/e-mail temporário/)
    // The rest of the package's messages stay.
    expect(localizations.at(-1)?.unstable__errors.form_password_validation_failed).toBe("Senha incorreta")
  })

  it.each(["en", "es", "pt"])("says what went wrong in one line, in %s", async (language) => {
    await speak(language)
    await show(<LocalizedClerkProvider publishableKey="pk_test">{null}</LocalizedClerkProvider>)
    const errors = localizations.at(-1)!.unstable__errors
    for (const code of [
      "form_identifier_not_found",
      "form_password_incorrect",
      "form_code_incorrect",
      // Not in the package in any language: Clerk's own English was what everyone read.
      "verification_expired",
      "verification_failed",
      "too_many_requests",
    ]) {
      expect(errors[code], code).toBeTruthy()
      // What fits under a field on a phone, which is the room the form keeps (clerk-appearance.ts).
      expect(errors[code]!.length, code).toBeLessThanOrEqual(42)
    }
  })
})
