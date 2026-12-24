import { useEffect } from "react"
import { LogOut } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard/DashboardLayout"
import { DeleteAccountDialog } from "@/components/dashboard/DeleteAccountDialog"
import { PlanUsagePanel } from "@/components/dashboard/PlanUsagePanel"
import { PlatformsPanel } from "@/components/dashboard/PlatformsPanel"
import { UserAvatar, useDisplayName, useSignOut } from "@/components/dashboard/UserMenu"
import { BUTTON_SECONDARY_SM, STICKER } from "@/components/landing/sticker"
import { LanguageSwitch, ThemeSwitch } from "@/components/layout/preferences"
import PageWaiting from "@/components/loading/PageWaiting"
import { useAuth } from "@/hooks/useAuth"
import { useRouter } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"

/**
 * Everything about the account on one page: who it is, the page's language and theme and the
 * plan on one side; the platforms on the cards, with their keys, on the other; deleting it last.
 */
export default function SettingsPage() {
  const t = useTranslations("settings")
  const tHeader = useTranslations("header")
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const displayName = useDisplayName()
  const signOut = useSignOut()

  useEffect(() => {
    if (!authLoading && !user) router.push("/login")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, !user])

  if (!user) return <PageWaiting />

  return (
    <DashboardLayout title={t("title")} width="pair">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <section className={cn(STICKER, "p-5")}>
            <div className="flex items-center gap-4">
              <UserAvatar className="h-[72px] w-[72px]" textClassName="text-2xl" />
              <div className="min-w-0">
                <h2 className="truncate font-body text-[21px] font-extrabold leading-tight">{displayName}</h2>
                <p className="mt-0.5 truncate text-[15px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
            {/* Nothing here to edit: a user name field used to save to a column no card reads. */}
            <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">{t("profile.description")}</p>
            <button type="button" onClick={signOut} className={cn(BUTTON_SECONDARY_SM, "mt-4 w-full")}>
              <LogOut className="h-4 w-4" aria-hidden />
              {tHeader("signOut")}
            </button>
          </section>

          <section className={cn(STICKER, "p-5")}>
            <h2 className="font-body text-[19px] font-extrabold">{t("appearance.title")}</h2>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-[15px] font-bold">{tHeader("language")}</span>
              <LanguageSwitch />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-[15px] font-bold">{t("appearance.theme")}</span>
              <ThemeSwitch />
            </div>
          </section>

          <PlanUsagePanel />
        </div>

        <div className="grid gap-6">
          <PlatformsPanel />
          <section className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[20px] border-2 border-destructive bg-card p-5">
            <div className="min-w-0 flex-1 basis-[280px]">
              <h2 className="font-body text-[19px] font-extrabold">{t("account.dangerZone")}</h2>
              <p className="mt-1 text-[15px] text-muted-foreground">{t("account.dangerZoneDescription")}</p>
            </div>
            <DeleteAccountDialog />
          </section>
        </div>
      </div>
    </DashboardLayout>
  )
}
