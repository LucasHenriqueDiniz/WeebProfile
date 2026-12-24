import { RotateCw } from "lucide-react"
import { AuthDecoration, AuthNotice } from "@/components/auth/AuthDecoration"
import { BUTTON_SECONDARY } from "@/components/landing/sticker"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"

/**
 * Clerk did not load: blocked by the network or by an extension, or down. Says so, because
 * the form cannot be drawn and its skeleton would pulse forever.
 */
export function AuthUnavailable({ title }: { title: string }) {
  const t = useTranslations("auth.unavailable")
  return (
    <AuthDecoration title={title}>
      <AuthNotice>{t("blocked")}</AuthNotice>
      <button type="button" onClick={() => window.location.reload()} className={cn(BUTTON_SECONDARY, "mt-4 w-full")}>
        <RotateCw className="h-5 w-5" aria-hidden />
        {t("retry")}
      </button>
    </AuthDecoration>
  )
}
