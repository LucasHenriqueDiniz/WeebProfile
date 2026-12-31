import { useEffect, useState, type ReactNode } from "react"
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Info,
  Link2,
  Loader2,
  Pencil,
  RefreshCw,
} from "lucide-react"
import { CardFailureNotice } from "@/components/dashboard/CardFailureNotice"
import { DashboardLayout } from "@/components/dashboard/DashboardLayout"
import { PanelCard, PanelGroup, Snippet } from "@/components/dashboard/PanelCard"
import { ProfileReadmePanel } from "@/components/dashboard/ProfileReadmePanel"
import { SideBySidePanel } from "@/components/dashboard/SideBySidePanel"
import { STATUS_DOT } from "@/components/dashboard/SvgLibraryCard"
import { TILE_PLUGINS, TilesPanel } from "@/components/dashboard/TilesPanel"
import { BUTTON_COPY, BUTTON_ICON, BUTTON_SECONDARY_SM, STICKER } from "@/components/landing/sticker"
import { LoadFailedCard } from "@/components/loading/LoadFailed"
import PageWaiting from "@/components/loading/PageWaiting"
import { readOnTheWay } from "@/lib/loading/ready"
import { GITHUB_PAGE, GithubPageToggle, type GithubPage } from "@/components/preview/GithubPage"
import { GithubPreviewLink } from "@/components/preview/GithubPreviewLink"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/useAuth"
import { useCutOffCheck } from "@/hooks/useCutOffCheck"
import { useGenerationErrorText } from "@/hooks/useGenerationErrorText"
import { useStoredTiles } from "@/hooks/useStoredTiles"
import { useRouter } from "@/i18n/navigation"
import { useLocale, useTranslations } from "@/i18n/use-translations"
import { ApiException, svgApi } from "@/lib/api"
import type { Svg } from "@/lib/db/schema"
import { useCardTitle } from "@/lib/plugins/card-title"
import { generationErrorNeedsEdit, refusedKey } from "@/lib/plugins/generation-error"
import { cn } from "@/lib/utils"
import { readEmbedAlt, writeEmbedAlt } from "@/lib/utils/embed-prefs"
import { guessGithubLogin } from "@/lib/utils/github-profile"
import { generateMarkdown } from "@/lib/utils/markdown"
import { nextRefreshAt } from "@/lib/utils/nightly-run"
import { formatRelative } from "@/lib/utils/relative-time"
import { asShown, generationStuckAt } from "@/lib/utils/stuck-generation"
import { publicNarrowSvgUrl, publicSvgUrl } from "@/lib/utils/svg-url"
import { useParams, useSearchParams } from "@/src/compat/next-navigation"
import { couldNotRead, useSvgStore } from "@/stores/svg-store"
import { useThemeStore } from "@/stores/theme-store"

export default function SvgViewPage() {
  const t = useTranslations("view")
  const tEmbed = useTranslations("embed")
  const tStyle = useTranslations("wizard.style.options")
  const { cardTitle } = useCardTitle()
  const siteTheme = useThemeStore((state) => state.resolvedTheme)
  const [page, setPage] = useState<GithubPage>(siteTheme)
  const errorText = useGenerationErrorText()
  const locale = useLocale()
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { toast } = useToast()
  const svgId = params.id as string
  const urlFromQuery = searchParams.get("url")
  const { getSvg, getSvgSync, svgReadAt, updateSvg, svgs: allSvgs, fetchSvgs } = useSvgStore()

  // Tentar pegar do cache imediatamente (síncrono)
  const cachedSvg = getSvgSync(svgId)
  const [savedSvg, setSvg] = useState<Svg | null>(cachedSvg || null)
  const [readAt, setReadAt] = useState(() => svgReadAt(svgId))
  const svg = savedSvg && asShown(savedSvg, readAt)
  const [imageFailed, setImageFailed] = useState(false)
  const [loading, setLoading] = useState(!cachedSvg) // Só loading se não tiver cache
  const [copied, setCopied] = useState(false)
  const [generating, setGenerating] = useState(false)
  // What the user typed as alt text; null until they do, and then the SVG's name applies.
  const [typedAlt, setTypedAlt] = useState<string | null>(() => readEmbedAlt(svgId))

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return
    }

    if (user && svgId) {
      const cached = getSvgSync(svgId)
      if (cached) {
        setSvg(cached)
        setReadAt(svgReadAt(svgId))
        setLoading(false)
      }
      // The cached row may be from before an edit, which generates again and comes here:
      // on its own it said a card that had just been fixed was not updating. Unless it is what
      // was read on the way to this page.
      if (!cached || !readOnTheWay(svgId)) loadSvg(cached)
    }
    // The id, not the user: useAuth builds a new object on every render, and this fetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, authLoading, svgId])

  // The other SVGs: the half ones can share a row with this one, and a github plugin
  // username is a guess at the README's owner. Cached by the store for 5 minutes.
  useEffect(() => {
    if (user) fetchSvgs()
    // The id here too: while the list could not be read, every render asked for it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  /** Asks the server for the card. When it does not answer, the one on screen stays. */
  const readSvg = async () => {
    const svgData = await getSvg(svgId, true)
    if (svgData) {
      setSvg(svgData)
      setReadAt(svgReadAt(svgId))
    }
    return svgData
  }
  useCutOffCheck(savedSvg ? [savedSvg] : [], readAt, readSvg)

  const loadSvg = async (cached: Svg | null) => {
    // Só mostrar loading se realmente não tiver dados
    if (!cached) setLoading(true)
    await readSvg()
    setLoading(false)
  }

  // Polling para verificar status da geração, só enquanto ela pode estar rodando: do limite
  // em diante, quem pergunta é o useCutOffCheck, até uma resposta chegar.
  const waitUntil = svg?.status === "generating" ? generationStuckAt(svg.updatedAt) : null
  useEffect(() => {
    if (waitUntil === null) return

    // Verificar se já está gerando antes de iniciar polling
    let isPolling = true

    const interval = setInterval(async () => {
      if (!isPolling || Date.now() > waitUntil) {
        clearInterval(interval)
        return
      }

      try {
        const updatedSvg = await readSvg()
        // Se completou ou falhou, parar polling
        if (updatedSvg?.status === "completed" || updatedSvg?.status === "failed") {
          isPolling = false
          clearInterval(interval)
        }
      } catch (error) {
        console.error("Error polling SVG status:", error)
        // Em caso de erro, parar polling para evitar spam
        isPolling = false
        clearInterval(interval)
      }
    }, 3000) // Verificar a cada 3 segundos (reduzido de 2s)

    return () => {
      isPolling = false
      clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitUntil, svgId]) // Só re-executar se for outra geração

  const altText = typedAlt?.trim() || svg?.name || "Profile"
  const stored = useStoredTiles(user && savedSvg ? svgId : null, savedSvg?.lastGeneratedAt ?? null)
  const narrowUrl = stored.narrow ? publicNarrowSvgUrl(svgId) : undefined

  const handleCopyMarkdown = async () => {
    if (!svg || !(svg.storageUrl || urlFromQuery)) return
    const markdown = generateMarkdown({
      alt: altText,
      url: publicSvgUrl(svgId),
      size: (svg.size as "half" | "full") || "half",
      narrowUrl,
    })

    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      toast({
        title: t("markdown.toastCopied"),
        description: t("markdown.toastCopiedDescription"),
      })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({
        title: t("markdown.toastError"),
        description: t("markdown.toastErrorDescription"),
        variant: "destructive",
      })
    }
  }

  const handleCopyUrl = async () => {
    if (!(svg?.storageUrl || urlFromQuery)) return
    const url = publicSvgUrl(svgId)

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast({
        title: t("url.toastCopied"),
        description: t("url.toastCopiedDescription"),
      })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({
        title: t("url.toastError"),
        description: t("url.toastErrorDescription"),
        variant: "destructive",
      })
    }
  }

  const handleForceGenerate = async () => {
    if (!svg || !savedSvg) return

    try {
      setGenerating(true)

      // Atualizar status imediatamente - o useEffect vai fazer polling automaticamente
      const started = { status: "generating", updatedAt: new Date().toISOString() }
      updateSvg(svgId, started)
      setSvg({ ...svg, ...started })

      const result = await svgApi.generate(svgId, true) // force = true

      // Atualizar com dados retornados se disponível
      if (result.svg) {
        const updatedSvgData = {
          ...svg,
          ...result.svg,
          status: result.svg.status || "generating",
        }
        updateSvg(svgId, {
          status: updatedSvgData.status,
          storageUrl: updatedSvgData.storageUrl,
          lastGeneratedAt: updatedSvgData.lastGeneratedAt,
        })
        setSvg(updatedSvgData)
      }

      toast({
        title: t("toast.generating"),
        description: t("toast.generatingDescription"),
      })

      // Recarregar do servidor após um delay para pegar dados atualizados
      // O useEffect já vai fazer polling, mas vamos forçar um refresh inicial
      setTimeout(readSvg, 3000)
    } catch (error) {
      // Back to how it was, and then to what the server says: the attempt can have failed
      // there. Left as started, it waited 30 minutes for a generation that did not exist.
      updateSvg(svgId, { status: savedSvg.status, updatedAt: savedSvg.updatedAt })
      setSvg(savedSvg)
      void readSvg()

      let errorMessage = t("toast.errorMessage")
      let errorTitle = t("toast.error")

      if (error instanceof ApiException) {
        // The generator timed out (generate.ts answers 503 with retryable: true)
        if (error.data.retryable) {
          errorTitle = t("toast.serviceStarting")
          errorMessage = error.data.message || t("toast.serviceStartingDescription")
        } else {
          errorMessage = errorText(error.data.message || error.data.error || error.message)
        }
      } else if (error instanceof Error) {
        errorMessage = error.message
      }

      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      // While the server works, the card's own "generating" status keeps the button off.
      setGenerating(false)
    }
  }

  const handleRetryGenerate = async () => {
    try {
      setGenerating(true)
      await svgApi.generate(svgId, false)
      const started = { status: "generating", updatedAt: new Date().toISOString() }
      updateSvg(svgId, started)
      if (svg) setSvg({ ...svg, ...started })
      toast({
        title: t("toast.generating"),
        description: t("toast.generatingDescription"),
      })
      // Recarregar após um delay com force para pegar dados atualizados
      setTimeout(() => {
        loadSvg(svg)
      }, 2000)
    } catch (error) {
      let errorMessage = t("toast.errorMessage")
      let errorTitle = t("toast.error")

      if (error instanceof ApiException) {
        // The generator timed out (generate.ts answers 503 with retryable: true)
        if (error.data.retryable) {
          errorTitle = t("toast.serviceStarting")
          errorMessage = error.data.message || t("toast.serviceStartingDescription")
        } else {
          errorMessage = errorText(error.data.message || error.data.error || error.message)
        }
      } else if (error instanceof Error) {
        errorMessage = error.message
      }

      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setGenerating(false)
    }
  }

  // Only with nothing to show: a card kept from before stays on screen while it is read again.
  if (!user || (loading && !svg && !urlFromQuery)) return <PageWaiting />

  if (!svg && !urlFromQuery && couldNotRead(svgId)) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <LoadFailedCard />
        </div>
      </DashboardLayout>
    )
  }

  if (!svg && !urlFromQuery) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center px-6">
          <div className={cn(STICKER, "w-full max-w-md p-8 text-center")}>
            <img src="/sora/sora-head.webp" alt="" className="mx-auto mb-4 h-12 w-12 object-contain" />
            <h2 className="font-display text-xl">{t("notFound.title")}</h2>
            <p className="mt-2 text-[15px] text-muted-foreground">{t("notFound.description")}</p>
            <Button onClick={() => router.push("/dashboard")} className="mt-6 w-full">
              {t("backToDashboard")}
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Adicionar timestamp para forçar reload da imagem (cache busting)
  // Usar lastGeneratedAt como chave para forçar reload quando a imagem é regenerada
  const baseImageUrl = svg?.storageUrl || urlFromQuery
  const cacheBuster = svg?.lastGeneratedAt
    ? new Date(svg.lastGeneratedAt).getTime()
    : svg?.updatedAt
      ? new Date(svg.updatedAt).getTime()
      : Date.now()
  const imageUrl = baseImageUrl ? `${baseImageUrl}${baseImageUrl.includes("?") ? "&" : "?"}t=${cacheBuster}` : null

  // What gets pasted is the stable address; the bucket URL only feeds the preview above.
  const publicUrl = baseImageUrl ? publicSvgUrl(svgId) : null
  const markdownCode =
    svg && publicUrl
      ? generateMarkdown({
          alt: altText,
          url: publicUrl,
          size: (svg.size as "half" | "full") || "half",
          narrowUrl,
        })
      : ""

  // Generated ones only: a README pointing at an SVG with nothing in R2 shows a broken image.
  const otherHalves =
    svg?.size === "half"
      ? allSvgs.filter((other) => other.id !== svgId && other.size === "half" && other.storageUrl)
      : []
  const guessedLogin = guessGithubLogin(user?.user_metadata.github_login, [
    ...(svg ? [svg] : []),
    ...allSvgs.filter((other) => other.id !== svgId),
  ])
  const nextRefresh = svg ? nextRefreshAt(svg, new Date()) : null

  const plugins: string[] = (svg?.pluginsOrder || "")
    .split(",")
    .map((p: string) => p.trim())
    .filter(Boolean)

  const status = svg?.status ?? "completed"
  const statusLabel =
    status === "completed"
      ? t("completed")
      : status === "generating"
        ? t("generating")
        : status === "pending"
          ? t("pending")
          : t("error")
  const title = svg ? cardTitle(svg) : t("title")
  const edit = () => router.push(`/dashboard/${svgId}/edit`)
  const when = (value: string) => ({
    title: new Date(value).toLocaleString(locale),
    children: formatRelative(value, locale),
  })

  return (
    <DashboardLayout
      title={title}
      // Outside the <h1>: a heading should not contain a control.
      leading={
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className={cn(BUTTON_ICON, "-ml-3 md:mt-0.5")}
          aria-label={t("backToDashboard")}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      }
      description={
        svg && (
          <span className="flex items-center gap-2">
            <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", STATUS_DOT[status] ?? "bg-muted-foreground")} />
            <span className={cn("font-bold", status === "failed" ? "text-destructive" : "text-foreground")}>
              {statusLabel}
            </span>
            {svg.lastGeneratedAt && status === "completed" && <span {...when(svg.lastGeneratedAt)} />}
          </span>
        )
      }
      actions={
        svg && (
          <div className="flex items-center gap-2">
            <button type="button" className={BUTTON_SECONDARY_SM} onClick={edit}>
              <Pencil className="h-4 w-4" aria-hidden />
              {t("edit")}
            </button>
            <button
              type="button"
              className={BUTTON_SECONDARY_SM}
              onClick={handleForceGenerate}
              disabled={generating || status === "generating"}
              aria-label={t("regenerate")}
            >
              <RefreshCw className={cn("h-4 w-4", generating && "animate-spin")} aria-hidden />
              <span className="hidden sm:inline">{t("regenerate")}</span>
            </button>
          </div>
        )
      }
    >
      {/* Without an image, the area of the card below shows the error itself. */}
      {svg && imageUrl && (
        <CardFailureNotice svg={svg} onFix={svg.status === "failed" && refusedKey(svg.lastError) ? edit : undefined} />
      )}

      {/* The README is as wide as the card: a half one in the middle of a wide page looked lost. */}
      <div
        className={cn(
          "grid items-start gap-5 lg:grid-rows-[auto_1fr] lg:gap-6",
          svg?.size === "full" ? "lg:grid-cols-[minmax(0,1fr)_400px]" : "lg:grid-cols-[minmax(0,467px)_minmax(0,1fr)]"
        )}
      >
        {/* What the person came for: first on a phone, at the top of the side on a wide screen. */}
        <section className={cn(STICKER, "p-5 lg:col-start-2 lg:row-start-1")}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="min-w-0 flex-1 basis-[260px]">
              <h2 className="font-display text-[22px] leading-tight">{t("markdown.pasteTitle")}</h2>
              <p className="mt-1 text-[15px] leading-snug text-muted-foreground">{t("markdown.pasteHint")}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              // The code is another when the card has a phone version
              disabled={!markdownCode || stored.waiting}
              className={cn(BUTTON_COPY, "flex-1 basis-[210px]")}
            >
              {copied ? (
                <Check className="stick h-5 w-5" strokeWidth={3} aria-hidden />
              ) : (
                <Copy className="h-5 w-5" aria-hidden />
              )}
              {copied ? t("markdown.copied") : t("markdown.copyCode")}
            </button>
          </div>
          {markdownCode && (
            <div className="mt-4">
              <Snippet>{markdownCode}</Snippet>
              {narrowUrl && <p className="mt-2 text-[13px] text-muted-foreground">{tEmbed("phone")}</p>}
            </div>
          )}
          {svg && (
            <details className="group mt-1">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-[14px] font-bold text-link [&::-webkit-details-marker]:hidden">
                <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden />
                {tEmbed("altLabel")}
              </summary>
              <Label htmlFor="embed-alt" className="sr-only">
                {tEmbed("altLabel")}
              </Label>
              <Input
                id="embed-alt"
                value={typedAlt ?? svg.name ?? ""}
                onChange={(e) => {
                  setTypedAlt(e.target.value)
                  writeEmbedAlt(svgId, e.target.value)
                }}
                placeholder={svg.name}
              />
              <p className="mt-1.5 text-[13px] text-muted-foreground">{tEmbed("altHint")}</p>
            </details>
          )}
        </section>

        <section
          aria-label={t("preview.title")}
          className={
            "overflow-hidden rounded-[20px] border-2 border-foreground bg-card lg:col-start-1 lg:row-span-2 lg:row-start-1"
          }
        >
          <div className="flex h-12 items-center gap-2 border-b-2 border-foreground pl-4 pr-1.5">
            <p className="flex-1 font-mono text-[14px] font-medium">README.md</p>
            {imageUrl && !imageFailed && (
              <GithubPreviewLink
                source={{ card: svgId }}
                className="mr-1 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-[14px] font-bold hover:bg-accent"
              />
            )}
            <GithubPageToggle page={page} onChange={setPage} />
          </div>
          <div style={{ background: GITHUB_PAGE[page], colorScheme: page }} className="p-3 md:p-6">
            {imageUrl && !imageFailed ? (
              <img
                key={`${svg?.id}-${cacheBuster}`}
                src={imageUrl}
                alt={title}
                className="mx-auto block h-auto w-full"
                style={{ maxWidth: svg?.size === "full" ? 830 : 415 }}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div
                className={cn(
                  "flex min-h-[300px] flex-col items-center justify-center gap-2 text-center",
                  page === "dark" ? "text-[#e6edf3]" : "text-[#1f2328]"
                )}
              >
                {imageUrl ? (
                  <>
                    <p className="text-[17px] font-extrabold">{t("preview.errorLoading")}</p>
                    <p className="text-[15px]">{t("preview.errorLoadingDescription")}</p>
                  </>
                ) : svg?.status === "failed" ? (
                  <>
                    <img
                      src="/sora/sora-head.webp"
                      alt=""
                      width={56}
                      height={56}
                      className="h-14 w-14 object-contain"
                    />
                    <p className="text-[17px] font-extrabold">{t("preview.errorGenerating")}</p>
                    {svg.lastError && (
                      <p className="max-w-md whitespace-pre-line break-words text-[15px]">{errorText(svg.lastError)}</p>
                    )}
                    {svg.lastError && (generationErrorNeedsEdit(svg.lastError) || refusedKey(svg.lastError)) ? (
                      <Button className="mt-2" onClick={edit}>
                        {t("edit")}
                      </Button>
                    ) : (
                      <Button className="mt-2" onClick={handleRetryGenerate} disabled={generating}>
                        {generating && <Loader2 className="animate-spin" />}
                        {generating ? t("toast.generating") : t("preview.tryAgain")}
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin" aria-hidden />
                    <p className="text-[17px] font-extrabold">
                      {svg?.status === "generating" ? t("preview.generating") : t("preview.waiting")}
                    </p>
                    <p className="text-[15px]">{t("preview.waitingDescription")}</p>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        <div className="lg:col-start-2 lg:row-start-2">
          <PanelGroup>
            {svg && user && <ProfileReadmePanel userId={user.id} guessedLogin={guessedLogin} />}

            {svg && otherHalves.length > 0 && (
              <SideBySidePanel current={svg} currentAlt={altText} others={otherHalves} />
            )}

            {svg && TILE_PLUGINS.some((plugin) => plugins.includes(plugin)) && (
              <TilesPanel
                svgId={svgId}
                tiles={stored.tiles}
                waiting={stored.waiting || generating || status === "generating"}
              />
            )}

            {publicUrl && (
              <PanelCard
                icon={Link2}
                title={t("url.title")}
                action={
                  <span className="-my-1 -mr-2 flex items-center">
                    <button type="button" className={BUTTON_ICON} onClick={handleCopyUrl} aria-label={t("url.copyUrl")}>
                      <Copy className="h-[18px] w-[18px]" />
                    </button>
                    <a
                      href={publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={BUTTON_ICON}
                      aria-label={t("url.open")}
                    >
                      <ExternalLink className="h-[18px] w-[18px]" />
                    </a>
                  </span>
                }
              >
                <Snippet>{publicUrl}</Snippet>
              </PanelCard>
            )}

            {svg && (
              <PanelCard icon={Info} title={t("info.title")}>
                <dl className="divide-y divide-border text-[14px]">
                  <Fact label={t("info.style")}>
                    {tStyle(svg.style === "terminal" ? "terminal" : "default")} · {svg.size === "full" ? 830 : 415} px
                  </Fact>
                  {svg.lastGeneratedAt && (
                    <Fact label={t("info.lastGenerated")}>
                      <span {...when(svg.lastGeneratedAt)} />
                    </Fact>
                  )}
                  <Fact label={tEmbed("nextRefresh.label")}>
                    {nextRefresh ? (
                      <span
                        title={tEmbed("nextRefresh.nightly", {
                          time: nextRefresh.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }),
                        })}
                      >
                        {nextRefresh.toLocaleString(locale, { weekday: "short", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    ) : (
                      tEmbed("nextRefresh.paused")
                    )}
                  </Fact>
                  <Fact label={t("info.createdAt")}>
                    <span {...when(svg.createdAt)} />
                  </Fact>
                </dl>
              </PanelCard>
            )}
          </PanelGroup>
        </div>
      </div>
    </DashboardLayout>
  )
}

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right font-bold">{children}</dd>
  </div>
)
