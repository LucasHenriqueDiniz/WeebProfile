import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { MAX_SVGS_FREE_TIER } from "@/lib/config/plan"
import { cn } from "@/lib/utils"
import { useSvgStore } from "@/stores/svg-store"

/**
 * The plan and how much of it is used, in Settings > Account. It only showed under the
 * SVG list and in the bar's counter; the account tab had nothing but the danger zone.
 * Same store as the bar, refreshed once when the tab opens.
 */
export function PlanUsagePanel() {
  const t = useTranslations("dashboard.quota")
  const tAccount = useTranslations("settings.account")
  const count = useSvgStore((state) => state.svgs.length)
  const fetchSvgs = useSvgStore((state) => state.fetchSvgs)

  useEffect(() => {
    fetchSvgs()
  }, [fetchSvgs])

  const full = count >= MAX_SVGS_FREE_TIER

  return (
    <div className="mb-8">
      <h2 className="font-body text-[17px] font-extrabold">{tAccount("planTitle")}</h2>
      <div className="mt-3 rounded-2xl border-2 border-border px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-bold">{t("title")}</span>
              <span className="font-mono text-[14px] text-muted-foreground">
                {t("label", { count, max: MAX_SVGS_FREE_TIER })}
              </span>
            </div>
            <div className="mt-2 h-3 w-48 max-w-full overflow-hidden rounded-full border-2 border-foreground bg-card">
              <span
                className={cn("block h-full transition-all", full ? "bg-amber-400" : "bg-cyan-400")}
                style={{ width: `${Math.min(100, (count / MAX_SVGS_FREE_TIER) * 100)}%` }}
              />
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">{tAccount("planManage")}</Link>
          </Button>
        </div>
        {full && <p className="mt-2 text-[14px] text-muted-foreground">{tAccount("planFull")}</p>}
      </div>
    </div>
  )
}
