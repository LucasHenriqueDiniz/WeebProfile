import { Eye } from "lucide-react"
import { useTranslations } from "@/i18n/use-translations"
import { githubPreviewHref, type GithubPreviewSource } from "@/lib/preview/github-preview"

/** Opens the card on a page like the person's GitHub, in a new tab. */
export function GithubPreviewLink({ source, className }: { source: GithubPreviewSource; className?: string }) {
  const t = useTranslations("githubPreview")
  return (
    // A page of ours, so there is nobody to hide from: it starts with this tab's session, where
    // the demonstration is kept, and can close itself.
    // eslint-disable-next-line react/jsx-no-target-blank
    <a href={githubPreviewHref(source)} target="_blank" rel="opener" className={className} title={t("openHint")}>
      <Eye className="h-4 w-4" aria-hidden />
      <span className="max-md:sr-only">{t("open")}</span>
    </a>
  )
}
