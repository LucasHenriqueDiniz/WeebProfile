import { useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard/DashboardLayout"
import { StartCard } from "@/components/dashboard/StartCard"
import LoadingScreen from "@/components/loading/LoadingScreen"
import { useAuth } from "@/hooks/useAuth"
import { useRouter } from "@/i18n/navigation"

export default function NewCardPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!authLoading && !user) router.push("/login")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, !user])

  if (authLoading) return <LoadingScreen />
  if (!user) return null

  return (
    <DashboardLayout>
      <StartCard heading="h1" />
    </DashboardLayout>
  )
}
