import { Moon, Sun } from "lucide-react"
import { SEGMENTED } from "@/components/landing/sticker"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"

/** The page a card sits on in GitHub, light and dark. */
export const GITHUB_PAGE = { light: "#ffffff", dark: "#0d1117" } as const
export type GithubPage = keyof typeof GITHUB_PAGE

/** Shows the card on GitHub's light or dark page, whatever theme the site is on. */
export function GithubPageToggle({ page, onChange }: { page: GithubPage; onChange: (page: GithubPage) => void }) {
  const t = useTranslations("wizard.editor.page")
  return (
    <div role="group" aria-label={t("label")} className={cn(SEGMENTED, "rounded-xl")}>
      {(["light", "dark"] as const).map((option) => {
        const Icon = option === "light" ? Sun : Moon
        return (
          <button
            key={option}
            type="button"
            aria-pressed={page === option}
            aria-label={t(option)}
            title={t(option)}
            onClick={() => onChange(option)}
            className={cn(
              "flex h-8 w-9 items-center justify-center rounded-lg",
              page === option ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
          </button>
        )
      })}
    </div>
  )
}
