import { AlertTriangle, KeyRound } from "lucide-react"
import { BUTTON_PRIMARY_SM } from "@/components/landing/sticker"
import { useGenerationErrorText } from "@/hooks/useGenerationErrorText"
import { useLocale, useTranslations } from "@/i18n/use-translations"
import type { Svg } from "@/lib/db/schema"

/**
 * Why a card that still shows its old image stopped updating. A failed generation keeps
 * the last good one in the README, so without this the page looked fine apart from the
 * status, and the person never learned that, say, their token had been revoked.
 */
export function CardFailureNotice({
  svg,
  onFix,
}: {
  svg: Pick<Svg, "status" | "lastError" | "lastGeneratedAt">
  /** Goes to the key to replace, when that is what stopped the card. */
  onFix?: () => void
}) {
  const t = useTranslations("view.failure")
  const locale = useLocale()
  const errorText = useGenerationErrorText()
  if (svg.status !== "failed") return null

  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[20px] border-2 border-destructive bg-card p-4 text-[15px]"
    >
      <AlertTriangle className="h-7 w-7 flex-none self-start text-destructive" aria-hidden />
      <div className="min-w-0 flex-1 basis-[260px] space-y-0.5">
        <p className="text-[17px] font-extrabold text-destructive">
          {svg.lastGeneratedAt
            ? t("stoppedSince", {
                date: new Date(svg.lastGeneratedAt).toLocaleDateString(locale, { dateStyle: "long" }),
              })
            : t("stopped")}
        </p>
        {svg.lastError && <p className="whitespace-pre-line break-words">{errorText(svg.lastError)}</p>}
        <p className="text-muted-foreground">{t("oldImage")}</p>
      </div>
      {onFix && (
        <button type="button" onClick={onFix} className={BUTTON_PRIMARY_SM}>
          <KeyRound className="h-4 w-4" aria-hidden />
          {t("changeKey")}
        </button>
      )}
    </div>
  )
}
