import { ArrowRight, Check, Loader2, X } from "lucide-react"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { useAuth } from "@/hooks/useAuth"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { MAX_SVGS_FREE_TIER } from "@/lib/config/plan"
import { getPluginIcon } from "@/lib/plugin-icons"
import { PREVIEW_PLACEHOLDERS, type PreviewPluginId } from "@/lib/preview/public-preview"
import { cn } from "@/lib/utils"
import { Marker } from "../SectionHeading"
import { BUTTON_ICON, BUTTON_PRIMARY, BUTTON_SECONDARY, BUTTON_SECONDARY_SM } from "../sticker"
import { platformName, type PublicCard } from "./usePublicCard"

const TOTAL_PLUGINS = Object.keys(PLUGINS_METADATA).length
const TOTAL_SECTIONS = Object.values(PLUGINS_METADATA as Record<string, { sections?: unknown[] }>).reduce(
  (total, meta) => total + (meta.sections?.length ?? 0),
  0
)
// Rounded down: the "+" promises at least that many, and the text holds as sections are added.
const SECTIONS_FLOOR = Math.floor(TOTAL_SECTIONS / 10) * 10

/** What the product is and the way in: always on screen, and outside of the show. */
export function HeroCopy({ titleClassName }: { titleClassName?: string }) {
  const t = useTranslations("landing.hero")
  const { user } = useAuth()
  return (
    <>
      <h1 className={cn("font-display leading-[1.08]", titleClassName)}>
        {t("title")} <Marker>{t("titleHighlight")}</Marker>
      </h1>
      <p className="mt-3 max-w-[600px] text-[16px] font-medium leading-relaxed [text-wrap:pretty] sm:mt-4 md:text-[17px]">
        {t("subtitle")}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-5">
        <Link href={user ? "/dashboard/new" : "/signup"} className={BUTTON_PRIMARY}>
          {t("ctaPrimary")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
        {/* On a phone it comes after the show, which would be under the fold with it here. */}
        <Link href="/plugins" className={cn(BUTTON_SECONDARY, "max-sm:hidden")}>
          {t("ctaSecondary")}
        </Link>
      </div>
    </>
  )
}

export function HeroChecks({ className }: { className?: string }) {
  const t = useTranslations("landing.hero")
  return (
    <ul className={cn("text-[15px] font-bold", className)}>
      <li className="mb-3 sm:hidden">
        <Link href="/plugins" className={BUTTON_SECONDARY}>
          {t("ctaSecondary")}
        </Link>
      </li>
      {[
        t("badge", { plugins: TOTAL_PLUGINS, sections: SECTIONS_FLOOR }),
        t("check1", { max: MAX_SVGS_FREE_TIER }),
        t("check2"),
        t("check3"),
      ].map((text) => (
        <li key={text} className="flex gap-2">
          <Check className="mt-1 h-4 w-4 flex-none" strokeWidth={3.5} aria-hidden />
          {text}
        </li>
      ))}
    </ul>
  )
}

/** The one thing to type: a username, that swaps the example for the visitor's own card. */
export function PublicCardForm({
  card,
  plugin,
  onUse,
}: {
  card: PublicCard
  plugin: PreviewPluginId
  onUse: () => void
}) {
  const t = useTranslations("landing.hero")
  const tPreview = useTranslations("landing.preview")
  const Icon = getPluginIcon(plugin)
  const { state } = card

  if (card.saveHref) {
    return (
      <div className="flex gap-2">
        <a href={card.saveHref} className={cn(BUTTON_PRIMARY, "min-h-11 flex-1")}>
          {tPreview("save")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </a>
        <button
          type="button"
          onClick={card.clear}
          className={BUTTON_ICON}
          aria-label={t("show.back")}
          title={t("show.back")}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    )
  }
  return (
    <form
      onSubmit={(event) => {
        onUse()
        void card.submit(event)
      }}
    >
      <div className="flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">
            {plugin === "steam"
              ? tPreview("steamLabel")
              : tPreview("usernameLabel", { platform: platformName(plugin) })}
          </span>
          {Icon ? (
            <Icon
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
          ) : null}
          <input
            value={card.username}
            onChange={(event) => card.setUsername(event.target.value)}
            placeholder={PREVIEW_PLACEHOLDERS[plugin]}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={120}
            aria-describedby="hero-card-error"
            className="h-11 w-full rounded-xl border-2 border-foreground bg-card pl-9 pr-3 font-mono text-base placeholder:text-muted-foreground"
          />
        </label>
        <button
          type="submit"
          disabled={state.status === "loading" || !card.username.trim()}
          className={BUTTON_SECONDARY_SM}
        >
          {state.status === "loading" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {t("submit")}
        </button>
      </div>
      <p id="hero-card-error" role="status" className="text-[14px] font-bold text-destructive empty:hidden">
        {state.status === "error" ? state.message : null}
      </p>
    </form>
  )
}
