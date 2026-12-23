import { useEffect, useRef } from "react"
import { useRouter } from "@/i18n/navigation"
import { useAuth } from "@/hooks/useAuth"
import LoadingScreen from "@/components/loading/LoadingScreen"
import { RepositoryWizard } from "@/components/wizard/RepositoryWizard"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { useWizardBootstrap } from "@/hooks/useWizardBootstrap"

export default function NewRepositorySvgPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const { reset } = useRepositoryWizardStore()
  useWizardBootstrap()
  const hasResetRef = useRef(false)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return
    }
    if (user && !authLoading && !hasResetRef.current) {
      reset()
      hasResetRef.current = true
    }
  }, [user, authLoading, router, reset])

  if (authLoading) {
    return <LoadingScreen />
  }

  if (!user) {
    return null
  }

  return <RepositoryWizard />
}
