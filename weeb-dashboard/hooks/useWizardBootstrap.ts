import { useEffect } from "react"
import { useAuth } from "@/hooks/useAuth"
import { keepReading } from "@/lib/utils/keep-reading"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"

/**
 * Reads what the editors need (the profile, which keys are saved) when one opens, and again
 * if a later read of the keys fails, which clears `initialized`. A read that fails is
 * repeated until one lands.
 */
export function useWizardBootstrap(): void {
  const { user, loading } = useAuth()
  const { bootstrap, initialized } = useWizardBootstrapStore()
  // The id, not the user: useAuth builds a new object on every render, and with it a server
  // that was failing got one request after another.
  const userId = loading ? undefined : user?.id

  useEffect(() => {
    if (!userId || initialized) return
    void bootstrap()
    return keepReading(bootstrap, { from: Date.now() + 2000, retry: 4000 })
  }, [userId, initialized, bootstrap])
}
