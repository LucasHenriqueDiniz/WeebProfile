import { useHoldLoading } from "@/components/loading/PageWaiting"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"

/**
 * The place of a card whose drawing is on its way: its lines, as on the loading screen
 * (components/loading/PageShape). `hold` is the most that screen stays for it.
 */
export function PreviewWaiting({ width, hold }: { width: number; hold?: number }) {
  const t = useTranslations("wizard.preview")
  useHoldLoading(true, hold)
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="animate-pulse space-y-4 py-2"
      style={{ width: `${width}px`, minHeight: "200px" }}
    >
      {["w-2/5", "w-4/5", "w-full", "w-3/4", "w-5/6"].map((line) => (
        <div key={line} className={cn("h-4 rounded-lg bg-[#8b949e]/25", line)} />
      ))}
    </div>
  )
}
