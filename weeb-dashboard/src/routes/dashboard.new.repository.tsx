import { useEffect, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { useAuth } from "@/hooks/useAuth"
import PageWaiting from "@/components/loading/PageWaiting"
import { RepositoryWizard } from "@/components/wizard/RepositoryWizard"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { useWizardBootstrap } from "@/hooks/useWizardBootstrap"

export default function NewRepositorySvgPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const { reset } = useRepositoryWizardStore()
  useWizardBootstrap()
  // The store may still have the card edited before, and the options are read once, when the
  // editor opens: it opens after the reset.
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return
    }
    if (user && !authLoading && !ready) {
      reset()
      setReady(true)
    }
  }, [user, authLoading, router, reset, ready])

  if (!user || !ready) return <PageWaiting />

  return <RepositoryWizard />
}
