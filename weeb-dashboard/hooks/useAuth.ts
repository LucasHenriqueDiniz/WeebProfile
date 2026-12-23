"use client"

import { useEffect, useState } from "react"
import { useUser, useClerk } from "@clerk/react"
import { DEMO_USER, demoState } from "@/lib/demo/session"

/**
 * Quanto esperar o Clerk carregar antes de desistir.
 *
 * `isLoaded` nunca vira true se o clerk.browser.js não baixar, e o ClerkProvider
 * envolve o RouterProvider inteiro (src/main.tsx) -- então a landing pública, que
 * não precisa de sessão nenhuma, ficava num spinner eterno. Aconteceu em produção
 * em 15/08/2026: bastou o navegador não alcançar o domínio do Clerk (bloqueador,
 * extensão de privacidade, rede corporativa -- domínio de auth de terceiro é alvo
 * comum de lista de bloqueio) para o site inteiro sumir para um visitante novo.
 *
 * 8s é folgado para uma conexão ruim e curto o bastante para não parecer travado.
 */
const AUTH_LOAD_TIMEOUT_MS = 8000

function useLoadTimeout(isLoaded: boolean): boolean {
  const [timedOut, setTimedOut] = useState(false)

  useEffect(() => {
    if (isLoaded) return
    const id = setTimeout(() => setTimedOut(true), AUTH_LOAD_TIMEOUT_MS)
    return () => clearTimeout(id)
  }, [isLoaded])

  return timedOut && !isLoaded
}

interface AuthUser {
  id: string
  email: string
  user_metadata: {
    user_name: string | null
    /** The GitHub login of the account linked through Clerk, which user_name may not be. */
    github_login: string | null
    preferred_username: string | null
    login: string | null
    full_name: string | null
    avatar_url: string | null
    picture: string | null
    name: string | null
  }
}

export function useAuth() {
  const { user, isLoaded } = useUser()
  const { signOut } = useClerk()
  // Antes de qualquer early return: hook não pode ficar atrás de condicional.
  const authUnavailable = useLoadTimeout(isLoaded)

  if (__DEMO__ && demoState()) {
    return {
      user: DEMO_USER as AuthUser,
      loading: false,
      authUnavailable: false,
      signOut: async () => void window.location.assign("/?demo=off"),
    }
  }

  const githubLogin =
    user?.externalAccounts.find((a: { provider: string }) => a.provider.includes("github"))?.username ?? null
  const mappedUser: AuthUser | null = user
    ? {
        id: user.id,
        email: user.primaryEmailAddress?.emailAddress ?? "",
        user_metadata: {
          user_name: user.username ?? githubLogin,
          github_login: githubLogin,
          preferred_username: user.username ?? null,
          login: user.username ?? null,
          full_name: user.fullName ?? null,
          avatar_url: user.imageUrl ?? null,
          picture: user.imageUrl ?? null,
          name: user.fullName ?? null,
        },
      }
    : null

  return {
    user: mappedUser,
    // Deixa de carregar ao estourar o timeout, mesmo sem o Clerk ter respondido.
    // Rota pública renderiza; rota protegida vê user null e manda para o login,
    // que usa authUnavailable para dizer o que houve em vez de girar de novo.
    loading: !isLoaded && !authUnavailable,
    authUnavailable,
    signOut: () => signOut(),
  }
}
