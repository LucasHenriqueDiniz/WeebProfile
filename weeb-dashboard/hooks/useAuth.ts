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

/** Desde quando se espera. Uma só para o site: a página que monta depois não recomeça a contar. */
let waitingSince: number | null = null

function useLoadTimeout(isLoaded: boolean): boolean {
  const left = () => AUTH_LOAD_TIMEOUT_MS - (Date.now() - (waitingSince ??= Date.now()))
  const [timedOut, setTimedOut] = useState(() => !isLoaded && left() <= 0)

  useEffect(() => {
    if (isLoaded) {
      waitingSince = null
      return
    }
    const id = setTimeout(() => setTimedOut(true), Math.max(0, left()))
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded])

  return timedOut && !isLoaded
}

/**
 * Whether the browser was signed in the last time, before Clerk answers: its cookie has the time
 * of the session, or 0. Only for what the page draws meanwhile, such as which button the bar has;
 * it proves nothing about who is there.
 */
export function seemsSignedIn(cookies = document.cookie): boolean {
  return /(?:^|;\s*)__client_uat(?:_[\w-]+)?=[1-9]/.test(cookies)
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
