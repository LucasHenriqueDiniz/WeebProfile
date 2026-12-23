import { useEffect } from "react"
import LoadingScreen from "@/components/loading/LoadingScreen"
import { useRouter } from "@/i18n/navigation"

/** A new card starts in the editor. This address stays for the links that already point to it. */
export default function NewCardPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace("/dashboard/new/profile")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <LoadingScreen />
}
