import { AuthDecoration } from "@/components/auth/AuthDecoration"
import { useTranslations } from "@/i18n/use-translations"

/**
 * Clerk did not load: blocked by the network or by an extension, or down. Says so, because
 * the form cannot be drawn and its skeleton would pulse forever.
 */
export function AuthUnavailable({ title }: { title: string }) {
  const t = useTranslations("auth.unavailable")
  return (
    <AuthDecoration title={title}>
      <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3">
        <p className="text-sm text-amber-300">{t("blocked")}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 text-sm font-semibold text-cyan-400 transition-colors hover:text-cyan-300"
        >
          {t("retry")}
        </button>
      </div>
    </AuthDecoration>
  )
}
