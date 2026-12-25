import { useEffect, useState } from "react"
import { forgetReturnTo, readReturnTo, withReturnTo } from "@/lib/return-to"
import { useRouter } from "@/src/compat/next-navigation"
import { useAuth } from "@/hooks/useAuth"
import { cameFromOldAddress } from "@/lib/auth/moved"
import { SignUp, ClerkLoaded, ClerkLoading } from "@clerk/react"
import { usePathname } from "@/i18n/navigation"
import PageWaiting from "@/components/loading/PageWaiting"
import { AuthDecoration, AuthNotice } from "@/components/auth/AuthDecoration"
import { AuthFormShape } from "@/components/auth/AuthFormShape"
import { AuthUnavailable } from "@/components/auth/AuthUnavailable"
import { clerkAppearance } from "@/components/auth/clerk-appearance"
import { useTranslations } from "@/i18n/use-translations"
import { authStep } from "@/lib/auth/step"
import { useThemeStore } from "@/stores/theme-store"

export default function SignupPage() {
  const router = useRouter()
  const t = useTranslations("auth")
  const { user, loading: authLoading, authUnavailable } = useAuth()
  const step = authStep(usePathname())
  const theme = useThemeStore((state) => state.resolvedTheme)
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

  // Clerk's steps after the first one say what they are themselves.
  const own = ({ start: "signup", create: "signup", back: "back", inside: undefined } as const)[step]

  return (
    <AuthDecoration
      title={own && t(`${own}.title`)}
      subtitle={own && t(`${own}.subtitle`)}
      says={t("signup.says")}
      way="signup"
      returnTo={returnTo}
    >
      {step === "start" && cameFromOldAddress() && (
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
          appearance={clerkAppearance(step, theme)}
          fallbackRedirectUrl="/dashboard"
          forceRedirectUrl={returnTo}
          signInForceRedirectUrl={returnTo}
        />
      </ClerkLoaded>
    </AuthDecoration>
  )
}
