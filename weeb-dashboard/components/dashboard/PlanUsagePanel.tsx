import { useEffect } from "react"
import { STICKER } from "@/components/landing/sticker"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { MAX_SVGS_FREE_TIER } from "@/lib/config/plan"
import { cn } from "@/lib/utils"
import { useSvgStore } from "@/stores/svg-store"

/** The plan and how much of it is used. Same store as the bar, refreshed once when it opens. */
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
    <section className={cn(STICKER, "p-5")}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-body text-[19px] font-extrabold">{t("title")}</h2>
        <Link href="/dashboard" className="text-[15px] font-bold text-link underline decoration-2 underline-offset-4">
          {tAccount("planManage")}
        </Link>
      </div>
      <p className="mt-2 text-[15px]">{t("label", { count, max: MAX_SVGS_FREE_TIER })}</p>
      <div className="mt-2.5 h-4 overflow-hidden rounded-full border-2 border-foreground bg-card">
        <span
          className={cn("block h-full origin-left", full ? "bg-amber-400" : "bg-cyan-400")}
          style={{ transform: `scaleX(${Math.min(1, count / MAX_SVGS_FREE_TIER)})` }}
        />
      </div>
      {full && <p className="mt-2.5 text-[14px] font-bold">{tAccount("planFull")}</p>}
    </section>
  )
}
