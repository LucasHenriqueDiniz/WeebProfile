import { useEffect, useState } from "react"
import { forgetReturnTo, readReturnTo, withReturnTo } from "@/lib/return-to"
import { useRouter } from "@/src/compat/next-navigation"
import { useAuth } from "@/hooks/useAuth"
import { cameFromOldAddress } from "@/lib/auth/moved"
import { SignUp, ClerkLoaded, ClerkLoading } from "@clerk/react"
import { Link } from "@/i18n/navigation"
import PageWaiting from "@/components/loading/PageWaiting"
import { AuthDecoration, AuthNotice } from "@/components/auth/AuthDecoration"
import { AuthFormShape } from "@/components/auth/AuthFormShape"
import { AuthUnavailable } from "@/components/auth/AuthUnavailable"
import { clerkAppearance } from "@/components/auth/clerk-appearance"
import { useTranslations } from "@/i18n/use-translations"

export default function SignupPage() {
  const router = useRouter()
  const t = useTranslations("auth")
  const { user, loading: authLoading, authUnavailable } = useAuth()
  // Same as the login page: where to go once the account exists.
  const [returnTo] = useState(() => readReturnTo(window.location))

  useEffect(() => {
    if (!authLoading && user) {
      forgetReturnTo()
      router.push(returnTo ?? "/dashboard")
    }
  }, [user, authLoading, router, returnTo])

  // Mostrar loading enquanto verifica autenticação
  // Mesmo guard do login: sem a key do Clerk, falha explicita em vez de loading eterno.
  if (!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY) {
    return (
      <AuthDecoration title={t("unavailable.signup")}>
        <AuthNotice>{t("unavailable.notConfigured")}</AuthNotice>
      </AuthDecoration>
    )
  }

  // Same as the login page: Clerk did not load, and its form never will.
  if (authUnavailable) {
    return <AuthUnavailable title={t("unavailable.signup")} />
  }

  if (authLoading) {
    return <PageWaiting />
  }

  return (
    <AuthDecoration
      title={t("signup.title")}
      subtitle={t("signup.subtitle")}
      says={t("signup.says")}
      steps
      returnTo={returnTo}
    >
      {cameFromOldAddress() && (
        <div className="mb-4">
          <AuthNotice>{t("moved")}</AuthNotice>
        </div>
      )}

      {/* The form as tall as it will be: until Clerk is there and then until it has drawn. */}
      <ClerkLoading>
        <AuthFormShape fields={2} className="animate-pulse" />
      </ClerkLoading>

      <ClerkLoaded>
        <SignUp
          fallback={<AuthFormShape fields={2} className="animate-pulse" />}
          routing="path"
          path="/signup"
          signInUrl={withReturnTo("/login", returnTo)}
          appearance={clerkAppearance}
          fallbackRedirectUrl="/dashboard"
          forceRedirectUrl={returnTo}
          signInForceRedirectUrl={returnTo}
        />
      </ClerkLoaded>

      {/* Switch to Login */}
      <p className="mt-6 text-center text-[15px]">
        {t("signup.hasAccount")}{" "}
        <Link
          href={withReturnTo("/login", returnTo)}
          className="font-bold text-link underline decoration-2 underline-offset-4"
        >
          {t("signup.signIn")}
        </Link>
      </p>
    </AuthDecoration>
  )
}
