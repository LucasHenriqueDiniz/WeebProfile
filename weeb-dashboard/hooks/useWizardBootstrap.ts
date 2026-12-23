import { useEffect } from "react"
import { useAuth } from "@/hooks/useAuth"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"

/** The wait before a failed read is made again; it doubles each time. */
const RETRY_MS = 2000

/**
 * Reads what the editors need (the profile, which keys are saved) when one opens, and again
 * if a later read of the keys fails, which clears `initialized`. A read that fails is
 * repeated, less and less often, until one lands.
 */
export function useWizardBootstrap(): void {
  const { user, loading } = useAuth()
  const { bootstrap, initialized } = useWizardBootstrapStore()
  // The id, not the user: useAuth builds a new object on every render, and with it a server
  // that was failing got one request after another.
  const userId = loading ? undefined : user?.id

  useEffect(() => {
    if (!userId || initialized) return
    let wait = RETRY_MS
    let timer: ReturnType<typeof setTimeout>
    const read = () => {
      void bootstrap()
      timer = setTimeout(read, wait)
      wait *= 2
    }
    read()
    return () => clearTimeout(timer)
  }, [userId, initialized, bootstrap])
}
