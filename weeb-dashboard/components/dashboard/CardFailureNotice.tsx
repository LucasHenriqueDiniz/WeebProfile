import { AlertTriangle } from "lucide-react"
import { useGenerationErrorText } from "@/hooks/useGenerationErrorText"
import { useLocale, useTranslations } from "@/i18n/use-translations"
import type { Svg } from "@/lib/db/schema"

/**
 * Why a card that still shows its old image stopped updating. A failed generation keeps
 * the last good one in the README, so without this the page looked fine apart from the
 * status, and the person never learned that, say, their token had been revoked.
 */
export function CardFailureNotice({ svg }: { svg: Pick<Svg, "status" | "lastError" | "lastGeneratedAt"> }) {
  const t = useTranslations("view.failure")
  const locale = useLocale()
  const errorText = useGenerationErrorText()
  if (svg.status !== "failed") return null

  return (
    <div
      role="status"
      className="mb-6 flex items-start gap-2.5 rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-950/40 dark:text-red-300"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <div className="min-w-0 space-y-1">
        <p className="font-semibold">
          {svg.lastGeneratedAt
            ? t("stoppedSince", {
                date: new Date(svg.lastGeneratedAt).toLocaleDateString(locale, { dateStyle: "long" }),
              })
            : t("stopped")}
        </p>
        {svg.lastError && <p className="whitespace-pre-line break-words">{errorText(svg.lastError)}</p>}
        <p>{t("oldImage")}</p>
      </div>
    </div>
  )
}
