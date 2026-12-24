import { useLayoutEffect } from "react"
import { useAuth } from "@/hooks/useAuth"
import { setSignedIn } from "@/lib/loading/ready"

/** Tells the pages that are on their way whether someone is signed in. */
export function AuthSignal() {
  const { user, loading } = useAuth()
  const someone = !!user
  useLayoutEffect(() => {
    if (!loading) setSignedIn(someone)
  }, [loading, someone])
  return null
}
