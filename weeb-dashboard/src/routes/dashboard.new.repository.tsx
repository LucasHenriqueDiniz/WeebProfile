import { useEffect, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { useAuth } from "@/hooks/useAuth"
import PageWaiting from "@/components/loading/PageWaiting"
import { RepositoryWizard } from "@/components/wizard/RepositoryWizard"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { ResumeDialog } from "@/components/wizard/ResumeDialog"
import { useUnsaved } from "@/hooks/useUnsaved"
import { useWizardBootstrap } from "@/hooks/useWizardBootstrap"
import { NEW_REPOSITORY, REPOSITORY_EDITOR } from "@/lib/unsaved"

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

  const unsaved = useUnsaved(NEW_REPOSITORY, ready ? REPOSITORY_EDITOR : null)

  if (!user || !ready) return <PageWaiting />

  return (
    <>
      <ResumeDialog open={unsaved.offered} onContinue={unsaved.resume} onDiscard={unsaved.discard} />
      <RepositoryWizard key={unsaved.round} />
    </>
  )
}
