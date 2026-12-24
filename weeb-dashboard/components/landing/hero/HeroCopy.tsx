import { ArrowRight, Check, ChevronDown, Loader2 } from "lucide-react"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { useAuth } from "@/hooks/useAuth"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { MAX_SVGS_FREE_TIER } from "@/lib/config/plan"
import { getPluginIcon } from "@/lib/plugin-icons"
import { isSuspended } from "@/lib/plugins/suspended"
import { PREVIEW_PLACEHOLDERS, PREVIEW_PLUGINS, type PreviewPluginId } from "@/lib/preview/public-preview"
import { cn } from "@/lib/utils"
import { Marker } from "../SectionHeading"
import { BUTTON_PRIMARY, BUTTON_SECONDARY_SM } from "../sticker"
import { platformName } from "./platforms"
import type { PublicCard } from "./usePublicCard"

const TOTAL_PLUGINS = Object.keys(PLUGINS_METADATA).length
const TOTAL_SECTIONS = Object.values(PLUGINS_METADATA as Record<string, { sections?: unknown[] }>).reduce(
  (total, meta) => total + (meta.sections?.length ?? 0),
  0
)
// Rounded down: the "+" promises at least that many, and the text holds as sections are added.
const SECTIONS_FLOOR = Math.floor(TOTAL_SECTIONS / 10) * 10

const SEE_ALL = "inline-flex min-h-11 items-center font-bold text-foreground underline decoration-2 underline-offset-4"

/** What the product is and the way in: always on screen, and outside of the film. */
export function HeroCopy({ href, titleClassName }: { href?: string; titleClassName?: string }) {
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
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 sm:mt-5">
        <Link
          href={href ?? (user ? "/dashboard/new" : "/signup")}
          className={cn(BUTTON_PRIMARY, "sm:min-h-14 sm:text-[18px]")}
        >
          {t(user ? "ctaUser" : "ctaPrimary")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
        {/* On a phone it comes after the film, which would be under the fold with it here. */}
        <Link href="/plugins" className={cn(SEE_ALL, "text-[16px] max-sm:hidden")}>
          {t("ctaSecondary")}
        </Link>
      </div>
      {!user && <p className="mt-3 text-[15px] font-bold">{t("ctaNote")}</p>}
    </>
  )
}

export function HeroChecks({ className }: { className?: string }) {
  const t = useTranslations("landing.hero")
  return (
    <ul className={cn("text-[15px] font-bold", className)}>
      <li className="mb-1 sm:hidden">
        <Link href="/plugins" className={SEE_ALL}>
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

const PLATFORMS = (Object.keys(PREVIEW_PLUGINS) as PreviewPluginId[]).filter((id) => !isSuspended(id))

/** The one thing to type: a username, for a sample of the visitor's own card. */
export function PublicCardForm({ card, onUse }: { card: PublicCard; onUse: () => void }) {
  const t = useTranslations("landing.hero.sample")
  const tPreview = useTranslations("landing.preview")
  const { state, plugin } = card
  const Icon = getPluginIcon(plugin)
  return (
    <form
      onSubmit={(event) => {
        onUse()
        void card.submit(event)
      }}
    >
      <div className="flex gap-2">
        <div className="flex h-11 min-w-0 flex-1 rounded-xl border-2 border-foreground bg-card focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          {/* The platform is an icon to look at and the browser's own list to press. */}
          <span className="relative flex w-[58px] flex-none items-center justify-center gap-0.5 border-r-2 border-foreground/15">
            {Icon ? <Icon aria-hidden className="h-5 w-5" /> : null}
            <ChevronDown aria-hidden className="h-4 w-4 text-muted-foreground" />
            <select
              value={plugin}
              onChange={(event) => card.setPlugin(event.target.value as PreviewPluginId)}
              aria-label={t("platform")}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {PLATFORMS.map((id) => (
                <option key={id} value={id}>
                  {platformName(id)}
                </option>
              ))}
            </select>
          </span>
          <input
            value={card.username}
            onChange={(event) => card.setUsername(event.target.value)}
            aria-label={
              plugin === "steam"
                ? tPreview("steamLabel")
                : tPreview("usernameLabel", { platform: platformName(plugin) })
            }
            placeholder={PREVIEW_PLACEHOLDERS[plugin]}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={120}
            aria-describedby="hero-card-error"
            className="min-w-0 flex-1 rounded-r-xl bg-transparent px-3 font-mono text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
        <button
          type="submit"
          disabled={state.status === "loading" || !card.username.trim()}
          className={BUTTON_SECONDARY_SM}
        >
          {state.status === "loading" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {t("submit")}
        </button>
      </div>
      <p id="hero-card-error" role="status" className="mt-1 text-[14px] font-bold text-destructive empty:hidden">
        {state.status === "error" ? state.message : null}
      </p>
    </form>
  )
}
