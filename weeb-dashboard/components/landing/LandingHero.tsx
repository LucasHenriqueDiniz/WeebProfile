"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, Check, Loader2 } from "lucide-react"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { useAuth } from "@/hooks/useAuth"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { MAX_SVGS_FREE_TIER } from "@/lib/config/plan"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import REAL_CARDS from "@/lib/landing/hero-real-cards.json"
import { getPluginIcon } from "@/lib/plugin-icons"
import { isSuspended } from "@/lib/plugins/suspended"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"
import {
  PREVIEW_PLACEHOLDERS,
  PREVIEW_PLUGINS,
  parsePreviewRequest,
  previewQuery,
  wizardPathFor,
  type PreviewPluginId,
  type PreviewRequest,
} from "@/lib/preview/public-preview"
import { withReturnTo } from "@/lib/return-to"
import { cn } from "@/lib/utils"
import { Marker } from "./SectionHeading"
import { BUTTON_PRIMARY, BUTTON_SECONDARY, BUTTON_SECONDARY_SM, STICKER } from "./sticker"

const PLATFORMS = (Object.keys(PREVIEW_PLUGINS) as PreviewPluginId[]).filter((id) => !isSuspended(id))

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; src: string; request: PreviewRequest }
  | { status: "error"; message: string }

const pluginName = (id: string) => pluginMeta(id)?.displayName ?? id

/**
 * A real card for this platform, when scripts/fetch-hero-real-cards.mjs has saved one
 * (public/hero/real): what the README shows before the visitor types anything.
 */
const realCard = (plugin: PreviewPluginId) =>
  REAL_CARDS.find((card) => card.plugin === plugin && card.style === "default") ?? null

/** The sections the real preview uses for this platform, as their static examples. */
const exampleSections = (plugin: PreviewPluginId) =>
  PREVIEW_PLUGINS[plugin].sections.flatMap((section) => {
    const size = SECTION_PREVIEWS[plugin]?.[section]?.default
    return size ? [{ section, width: size[0], height: size[1] }] : []
  })

const TOTAL_PLUGINS = Object.keys(PLUGINS_METADATA).length
const TOTAL_SECTIONS = Object.values(PLUGINS_METADATA as Record<string, { sections?: unknown[] }>).reduce(
  (total, meta) => total + (meta.sections?.length ?? 0),
  0
)
// Rounded down: the "+" promises at least that many, and the text holds as sections are added.
const SECTIONS_FLOOR = Math.floor(TOTAL_SECTIONS / 10) * 10

/**
 * What the site makes, on the right: a README with a real card in it, Sora over it, and the
 * platforms as stickers that swap the card. The one thing to type is a username, which shows
 * the visitor's own card (GET /api/preview). Building a card is the panel's: here is no style,
 * no section and no second step, and both buttons lead there.
 */
export function LandingHero() {
  const t = useTranslations("landing.hero")
  const tPreview = useTranslations("landing.preview")
  const { user } = useAuth()
  const [plugin, setPlugin] = useState<PreviewPluginId>("github")
  const [username, setUsername] = useState("")
  const [state, setState] = useState<State>({ status: "idle" })

  const src = state.status === "ready" ? state.src : null
  useEffect(() => {
    return () => {
      if (src) URL.revokeObjectURL(src)
    }
  }, [src])

  // Another platform goes back to the example: the card on screen would no longer be its.
  function choose(next: PreviewPluginId) {
    setPlugin(next)
    setState({ status: "idle" })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parsePreviewRequest(
      new URLSearchParams({ plugin, username: username.trim(), style: "default", theme: "default", size: "half" })
    )
    if (!parsed.ok) {
      setState({ status: "error", message: tPreview("errors.invalid") })
      return
    }
    setState({ status: "loading" })
    try {
      const response = await fetch(`/api/preview?${previewQuery(parsed.value)}`)
      if (response.ok && response.headers.get("content-type")?.includes("svg")) {
        setState({ status: "ready", src: URL.createObjectURL(await response.blob()), request: parsed.value })
        return
      }
      const code = ((await response.json().catch(() => ({}))) as { code?: string }).code
      const platform = pluginName(plugin)
      const message =
        code === "PREVIEW_USER_NOT_FOUND"
          ? tPreview("errors.notFound", { platform })
          : code === "PREVIEW_PROFILE_PRIVATE"
            ? // On Steam the profile can be public and only the games hidden
              tPreview(plugin === "steam" ? "errors.privateSteam" : "errors.private", { platform })
            : code === "PREVIEW_UNAVAILABLE"
              ? tPreview("errors.unavailable", { platform })
              : code === "PREVIEW_RATE_LIMITED"
                ? tPreview("errors.rateLimited", {
                    minutes: Math.max(1, Math.ceil((Number(response.headers.get("Retry-After")) || 60) / 60)),
                  })
                : tPreview("errors.generic")
      setState({ status: "error", message })
    } catch {
      setState({ status: "error", message: tPreview("errors.generic") })
    }
  }

  const says =
    state.status === "loading"
      ? t("sora.loading")
      : state.status === "ready"
        ? t("sora.ready", { username: state.request.username })
        : state.status === "error"
          ? state.message
          : t("sora.idle")
  const saveHref =
    state.status === "ready"
      ? user
        ? wizardPathFor(state.request)
        : withReturnTo("/signup", wizardPathFor(state.request))
      : null

  const real = realCard(plugin)
  const example = real ? [] : exampleSections(plugin)

  // Whether the card is taller than the window it shows in: only then does the bottom fade.
  const box = useRef<HTMLDivElement>(null)
  const [clipped, setClipped] = useState(false)
  const measureClip = useCallback(() => {
    if (box.current) setClipped(box.current.scrollHeight > box.current.clientHeight + 1)
  }, [])
  useEffect(() => {
    measureClip()
    window.addEventListener("resize", measureClip)
    return () => window.removeEventListener("resize", measureClip)
  }, [measureClip, plugin, state.status])
  const PluginIcon = getPluginIcon(plugin)

  return (
    <section id="top" className="desk border-b-2 border-foreground">
      <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-12 px-5 pb-14 pt-[104px] sm:px-6 lg:min-h-[min(100svh,820px)] lg:grid-cols-[minmax(0,1fr)_460px] lg:pb-12 lg:pt-[92px]">
        <div>
          <h1 className="font-display text-[46px] leading-[1.06] sm:text-[60px] lg:text-[68px]">
            {t("title")} <Marker>{t("titleHighlight")}</Marker>
          </h1>
          <p className="mt-5 max-w-[500px] text-[18px] font-medium leading-relaxed [text-wrap:pretty]">
            {t("subtitle")}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={user ? "/dashboard/new" : "/signup"} className={BUTTON_PRIMARY}>
              {t("ctaPrimary")}
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
            <Link href="/plugins" className={BUTTON_SECONDARY}>
              {t("ctaSecondary")}
            </Link>
          </div>
          <ul className="mt-7 grid gap-2 text-[15px] font-bold">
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
        </div>

        <div className="relative mx-auto w-full max-w-[460px] pt-[112px]">
          <img
            src="/sora/sora_main.webp"
            alt={t("soraAlt")}
            width={751}
            height={748}
            fetchPriority="high"
            className="hero-bob absolute left-1 top-0 w-[172px]"
          />
          <div
            className={cn(
              "absolute left-[178px] right-0 top-4 rounded-2xl rounded-bl-sm border-2 border-foreground bg-card px-3.5 py-2 text-[15px] font-bold leading-snug shadow-ledge-sm",
              state.status === "error" && "text-destructive"
            )}
          >
            <span aria-live="polite">{says}</span>
          </div>

          <div className={cn(STICKER, "relative overflow-hidden")}>
            <div className="flex h-10 items-center gap-2 border-b-2 border-foreground px-4 font-mono text-[14px] font-medium">
              <span className="truncate">
                {state.status === "ready"
                  ? `${state.request.username} / README.md`
                  : real
                    ? `${real.username} / README.md`
                    : "README.md"}
              </span>
              {state.status !== "ready" && !real && (
                <span className="ml-auto rounded-full bg-muted px-2.5 font-body text-[13px] font-bold">
                  {t("example")}
                </span>
              )}
            </div>
            {/* Always as tall, so that swapping the card moves nothing. One the visitor asked
                for is never cut. */}
            <div
              ref={box}
              className={cn("relative overflow-hidden bg-paper p-2.5", state.status !== "ready" && "h-[300px]")}
            >
              {state.status === "ready" ? (
                <img
                  src={state.src}
                  alt={tPreview("alt", {
                    platform: pluginName(state.request.plugin),
                    username: state.request.username,
                  })}
                  className="stick mx-auto block max-w-full"
                />
              ) : (
                <div key={plugin} className={cn("stick", state.status === "loading" && "animate-pulse opacity-40")}>
                  {real ? (
                    <img
                      src={`/hero/real/${real.plugin}-${real.style}.svg`}
                      alt={tPreview("alt", { platform: pluginName(real.plugin), username: real.username })}
                      width={real.width}
                      height={real.height}
                      onLoad={measureClip}
                      className="mx-auto block h-auto max-w-full"
                    />
                  ) : (
                    example.map((item) => (
                      <img
                        key={item.section}
                        src={`/previews/${plugin}/default/${item.section}.svg`}
                        alt=""
                        width={item.width}
                        height={item.height}
                        onLoad={measureClip}
                        className="mx-auto block h-auto max-w-full"
                      />
                    ))
                  )}
                </div>
              )}
              {clipped && state.status !== "ready" && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-paper to-transparent"
                />
              )}
            </div>

            {/* The stickers that swap it, and the field that makes it the visitor's. */}
            <div className="border-t-2 border-foreground p-3">
              <div
                role="group"
                aria-label={t("showLegend")}
                className="grid grid-cols-4 gap-1.5 sm:flex sm:justify-between sm:gap-1"
              >
                {PLATFORMS.map((id) => {
                  const Icon = getPluginIcon(id)
                  const selected = id === plugin
                  const category = pluginMeta(id)?.category
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selected}
                      aria-label={pluginName(id)}
                      title={pluginName(id)}
                      onClick={() => choose(id)}
                      className={cn(
                        "flex h-11 flex-1 items-center sm:max-w-12 justify-center rounded-xl border-2 text-[#14142b] transition-[transform,box-shadow] duration-150",
                        selected
                          ? "-translate-y-0.5 border-foreground bg-cyan-300 shadow-ledge-sm"
                          : cn(
                              "border-transparent hover:border-foreground",
                              category && CATEGORY_STYLE[category].sticker
                            )
                      )}
                    >
                      {Icon ? <Icon className="h-[18px] w-[18px]" /> : pluginName(id).slice(0, 2)}
                    </button>
                  )
                })}
              </div>
              {saveHref ? (
                <a href={saveHref} className={cn(BUTTON_PRIMARY, "mt-3 w-full")}>
                  {tPreview("save")}
                  <ArrowRight className="h-5 w-5" aria-hidden />
                </a>
              ) : (
                <form onSubmit={submit} className="mt-3 flex gap-2">
                  <label className="relative min-w-0 flex-1">
                    <span className="sr-only">
                      {plugin === "steam"
                        ? tPreview("steamLabel")
                        : tPreview("usernameLabel", { platform: pluginName(plugin) })}
                    </span>
                    {PluginIcon ? (
                      <PluginIcon
                        aria-hidden
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      />
                    ) : null}
                    <input
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      placeholder={PREVIEW_PLACEHOLDERS[plugin]}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={120}
                      className="h-11 w-full rounded-xl border-2 border-foreground bg-background pl-9 pr-3 font-mono text-base placeholder:text-muted-foreground"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={state.status === "loading" || !username.trim()}
                    className={BUTTON_SECONDARY_SM}
                  >
                    {state.status === "loading" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    {t("submit")}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
