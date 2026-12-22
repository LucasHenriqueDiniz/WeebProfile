import { useEffect, useState } from "react"
import { forgetReturnTo, readReturnTo, withReturnTo } from "@/lib/return-to"
import { useRouter } from "@/src/compat/next-navigation"
import { useAuth } from "@/hooks/useAuth"
import { SignUp, ClerkLoaded, ClerkLoading } from "@clerk/react"
import { Link } from "@/i18n/navigation"
import LoadingScreen from "@/components/loading/LoadingScreen"
import { AuthDecoration } from "@/components/auth/AuthDecoration"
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
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <p className="text-sm text-amber-300">{t("unavailable.notConfigured")}</p>
        </div>
      </AuthDecoration>
    )
  }

  // Same as the login page: Clerk did not load, and its form never will.
  if (authUnavailable) {
    return <AuthUnavailable title={t("unavailable.signup")} />
  }

  if (authLoading) {
    return <LoadingScreen />
  }

  return (
    <AuthDecoration title={t("signup.title")} subtitle={t("signup.subtitle")}>
      {/* Mesmo esqueleto do login: sem ele o card fica com um vão de segundos e
          depois salta quando o formulário do Clerk monta. */}
      <ClerkLoading>
        <div className="space-y-3" aria-hidden>
          <div className="h-10 animate-pulse rounded-xl bg-muted/60" />
          <div className="h-10 animate-pulse rounded-xl bg-muted/60" />
          <div className="flex items-center gap-3 py-1">
            <div className="h-px flex-1 bg-border" />
            <div className="h-2 w-6 animate-pulse rounded bg-muted/60" />
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="h-3 w-16 animate-pulse rounded bg-muted/60" />
          <div className="h-10 animate-pulse rounded-xl bg-muted/60" />
          <div className="h-10 animate-pulse rounded-xl bg-muted/40" />
        </div>
      </ClerkLoading>

      <ClerkLoaded>
        <SignUp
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
      <p className="text-[13px] text-center text-muted-foreground mt-6">
        {t("signup.hasAccount")}{" "}
        <Link
          href={withReturnTo("/login", returnTo)}
          className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
        >
          {t("signup.signIn")}
        </Link>
      </p>
    </AuthDecoration>
  )
}
