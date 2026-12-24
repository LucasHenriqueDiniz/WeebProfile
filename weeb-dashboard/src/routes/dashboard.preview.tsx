import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Eye, Monitor, Smartphone, X } from "lucide-react"
import { useDisplayName } from "@/components/dashboard/UserMenu"
import LoadingScreen from "@/components/loading/LoadingScreen"
import { GithubProfile, GithubRepository } from "@/components/preview/GithubMock"
import { FitWidth } from "@/components/preview/FitWidth"
import { GithubPageToggle, type GithubPage } from "@/components/preview/GithubPage"
import { SEGMENTED } from "@/components/landing/sticker"
import { LivePreview } from "@/components/wizard/LivePreview"
import { RepositoryLivePreview } from "@/components/wizard/RepositoryLivePreview"
import { useAuth } from "@/hooks/useAuth"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useNoIndex } from "@/hooks/useNoIndex"
import { useRouter } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import type { Svg } from "@/lib/db/schema"
import { readGithubPreview } from "@/lib/preview/github-preview"
import { REPOSITORY_DRAFT_KEY, readRepositoryDraft } from "@/lib/preview/repository-draft"
import { readGithubLogin } from "@/lib/utils/embed-prefs"
import { guessGithubLogin } from "@/lib/utils/github-profile"
import { cn } from "@/lib/utils"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { useSvgStore } from "@/stores/svg-store"
import { useThemeStore } from "@/stores/theme-store"
import { useWizardStore } from "@/stores/wizard-store"

/** The profile's draft, as its store names it (stores/wizard-store.ts). */
const PROFILE_DRAFT_KEY = "wizard-storage"

/**
 * The person's card on a page like their GitHub, before anything is published: their name and
 * picture, light or dark, computer or phone. It is behind the login, outside of what search
 * engines are let into, and reads only what this browser and the account already have. The
 * card being edited is followed as it changes in the other tab.
 */
export default function GithubPreviewPage() {
  const t = useTranslations("githubPreview")
  const { user, loading } = useAuth()
  const router = useRouter()
  const siteTheme = useThemeStore((state) => state.resolvedTheme)
  const [page, setPage] = useState<GithubPage>(siteTheme)
  const narrow = useMediaQuery("(max-width: 767px)")
  const [onPhone, setOnPhone] = useState(false)
  const phone = narrow || onPhone
  const [source] = useState(() => readGithubPreview(window.location.search))
  const name = useDisplayName()
  const { svgs, fetchSvgs, getSvg } = useSvgStore()
  const [card, setCard] = useState<Svg | null | undefined>(undefined)
  const repository = useRepositoryWizardStore()

  // robots.txt already keeps the signed-in pages out; this says it on the page too.
  useNoIndex()

  const cardId = source && "card" in source ? source.card : null
  const draft = source && "draft" in source ? source.draft : null

  useEffect(() => {
    if (!loading && !user) router.push("/login")
    if (!user) return
    // The list has the GitHub user names typed in the cards, a guess at whose page this is.
    void fetchSvgs()
    if (cardId) void getSvg(cardId).then(setCard)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, loading, cardId])

  useEffect(() => {
    if (draft === "repository") readRepositoryDraft()
    const follow = (event: StorageEvent) => {
      if (draft === "profile" && event.key === PROFILE_DRAFT_KEY) void useWizardStore.persist.rehydrate()
      if (draft === "repository" && event.key === REPOSITORY_DRAFT_KEY) readRepositoryDraft()
    }
    window.addEventListener("storage", follow)
    return () => window.removeEventListener("storage", follow)
  }, [draft])

  const repo = useMemo(() => {
    if (draft === "repository") return { owner: repository.owner, repo: repository.repo }
    const config = (card?.pluginsConfig as Record<string, { owner?: string; repo?: string }> | null | undefined)
      ?.github_repo
    return config ? { owner: config.owner ?? "", repo: config.repo ?? "" } : null
  }, [draft, card, repository.owner, repository.repo])

  if (loading || !user || (cardId && card === undefined)) return <LoadingScreen />

  const login =
    readGithubLogin(user.id) || guessGithubLogin(user.user_metadata.github_login, card ? [card, ...svgs] : svgs) || name
  const avatar = user.user_metadata.avatar_url || user.user_metadata.picture || null
  const image = card?.storageUrl
    ? `${card.storageUrl}?t=${new Date(card.lastGeneratedAt ?? card.updatedAt ?? 0).getTime()}`
    : null

  let content: ReactNode
  if (draft === "profile") content = <Draft store="profile" page={page} />
  else if (draft === "repository") content = <Draft store="repository" page={page} />
  else if (image)
    content = (
      <img
        src={image}
        alt=""
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: card?.size === "full" ? 830 : 415 }}
      />
    )
  else content = <p className="py-10 text-center text-[16px] font-semibold">{t("nothing")}</p>

  const mock = { page, phone, avatar, children: content }
  const screen = repo ? (
    <GithubRepository {...mock} login={repo.owner || login} repo={repo.repo || "readme"} />
  ) : (
    <GithubProfile {...mock} login={login} name={user.user_metadata.full_name || user.user_metadata.name || name} />
  )

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex flex-none items-center gap-x-3 gap-y-2 border-b-2 border-foreground bg-amber-300 py-2 pl-4 pr-2 text-[#14142b] md:pl-5">
        <Eye className="hidden h-6 w-6 flex-none sm:block" aria-hidden />
        <h1 className="min-w-0 flex-1 font-body text-[14px] font-bold leading-snug md:text-[16px]">
          <span className="font-extrabold">{t("title")}</span> {t(draft ? "sample" : "saved")}
        </h1>
        <div className="flex flex-none items-center gap-2 text-foreground">
          {!narrow && (
            <div role="group" aria-label={t("screen")} className={cn(SEGMENTED, "rounded-xl")}>
              {[
                { on: false, label: t("computer"), Icon: Monitor },
                { on: true, label: t("phone"), Icon: Smartphone },
              ].map(({ on, label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={onPhone === on}
                  aria-label={label}
                  title={label}
                  onClick={() => setOnPhone(on)}
                  className={cn(
                    "flex h-8 w-9 items-center justify-center rounded-lg",
                    onPhone === on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          )}
          <GithubPageToggle page={page} onChange={setPage} />
        </div>
        <button
          type="button"
          // A tab this site opened can be closed by it; one opened by hand goes back to the list.
          onClick={() => (window.opener ? window.close() : router.push("/dashboard"))}
          aria-label={t("close")}
          title={t("close")}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-xl hover:bg-black/10"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {phone && !narrow ? (
        <main className="desk min-h-0 flex-1 overflow-y-auto p-6">
          <div className="mx-auto h-full max-h-[844px] w-[394px] overflow-y-auto rounded-[28px] border-2 border-foreground shadow-ledge">
            {screen}
          </div>
        </main>
      ) : (
        <main className="min-h-0 flex-1 overflow-y-auto">{screen}</main>
      )}
    </div>
  )
}

/** The card being edited, drawn as in the editor and scaled down when the page is narrower. */
function Draft({ store, page }: { store: "profile" | "repository"; page: GithubPage }) {
  const profile = useWizardStore((state) => state.size)
  const repository = useRepositoryWizardStore((state) => state.size)
  const size = store === "profile" ? profile : repository
  return (
    <FitWidth width={size === "half" ? 415 : 830}>
      {store === "profile" ? <LivePreview page={page} /> : <RepositoryLivePreview page={page} />}
    </FitWidth>
  )
}
