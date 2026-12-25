import { useState, useEffect } from "react"
import { forgetReturnTo, readReturnTo, withReturnTo } from "@/lib/return-to"
import { useRouter } from "@/src/compat/next-navigation"
import { useAuth } from "@/hooks/useAuth"
import { cameFromOldAddress } from "@/lib/auth/moved"
import { SignIn, ClerkLoaded, ClerkLoading } from "@clerk/react"
import { Link } from "@/i18n/navigation"
import PageWaiting from "@/components/loading/PageWaiting"
import { AuthDecoration, AuthNotice } from "@/components/auth/AuthDecoration"
import { AuthFormShape } from "@/components/auth/AuthFormShape"
import { AuthUnavailable } from "@/components/auth/AuthUnavailable"
import { clerkAppearance } from "@/components/auth/clerk-appearance"
import { useTranslations } from "@/i18n/use-translations"

export default function LoginPage() {
  const [authError, setAuthError] = useState<{ code: string; description: string | null } | null>(null)
  const router = useRouter()
  const t = useTranslations("auth")
  const { user, loading: authLoading, authUnavailable } = useAuth()
  // Where the visitor was headed, e.g. the wizard with the card they previewed on the
  // landing page. Validated as same-origin; null means the usual /dashboard.
  const [returnTo] = useState(() => readReturnTo(window.location))

  useEffect(() => {
    if (!authLoading && user) {
      forgetReturnTo()
      router.push(returnTo ?? "/dashboard")
    }
  }, [user, authLoading, router, returnTo])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const error = params.get("error")
    const errorDescription = params.get("error_description")

    if (error) {
      setAuthError({ code: error, description: errorDescription })
      window.history.replaceState({}, "", withReturnTo("/login", returnTo))
    }
  }, [returnTo])

  // Sem a publishable key do Clerk o isLoaded nunca resolve e a página ficaria num
  // loading infinito — falha explícita em vez de spinner eterno.
  if (!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY) {
    return (
      <AuthDecoration title={t("unavailable.login")}>
        <AuthNotice>{t("unavailable.notConfigured")}</AuthNotice>
      </AuthDecoration>
    )
  }

  // O SDK não carregou dentro do timeout. Sem isto o esqueleto do ClerkLoading
  // abaixo giraria para sempre -- trocaria um spinner eterno por outro. O usuário
  // não consegue resolver, mas precisa saber que o problema não é a senha dele.
  if (authUnavailable) {
    return <AuthUnavailable title={t("unavailable.login")} />
  }

  // Mostrar loading enquanto verifica autenticação
  if (authLoading) {
    return <PageWaiting />
  }

  return (
    <AuthDecoration title={t("login.title")} subtitle={t("login.subtitle")} says={t("login.says")} returnTo={returnTo}>
      {cameFromOldAddress() && (
        <div className="mb-4">
          <AuthNotice>{t("moved")}</AuthNotice>
        </div>
      )}
      {authError && (
        <div className="mb-4">
          <AuthNotice>{authError.description || t("error", { error: authError.code })}</AuthNotice>
        </div>
      )}

      {/* The form as tall as it will be: until Clerk is there and then until it has drawn. */}
      <ClerkLoading>
        <AuthFormShape className="animate-pulse" />
      </ClerkLoading>

      <ClerkLoaded>
        <SignIn
          fallback={<AuthFormShape className="animate-pulse" />}
          routing="path"
          path="/login"
          // An e-mail without an account goes on to create it: who had one before production's own login has to.
          withSignUp
          signUpUrl={withReturnTo("/signup", returnTo)}
          appearance={clerkAppearance}
          fallbackRedirectUrl="/dashboard"
          forceRedirectUrl={returnTo}
          signUpForceRedirectUrl={returnTo}
        />
      </ClerkLoaded>

      {/* Switch to Signup */}
      <p className="mt-6 text-center text-[15px]">
        {t("login.noAccount")}{" "}
        <Link
          href={withReturnTo("/signup", returnTo)}
          className="font-bold text-link underline decoration-2 underline-offset-4"
        >
          {t("login.create")}
        </Link>
      </p>
    </AuthDecoration>
  )
}
