"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { ArrowLeft, Check } from "lucide-react"
import { BUTTON_ICON, BUTTON_PRIMARY_SM, BUTTON_SECONDARY_SM } from "@/components/landing/sticker"
import { PreferencesMenu } from "@/components/layout/preferences"
import { useDrawing } from "@/components/loading/PageWaiting"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import type { WizardTab } from "@/hooks/useWizardUIState"
import { useRouter } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { GithubPreviewLink } from "@/components/preview/GithubPreviewLink"
import { MissingMenu, type MissingField } from "./MissingMenu"

interface WizardShellProps {
  title: string
  isEditMode: boolean
  /** What is on the card and in which order. None for a card of one item, the repository's. */
  outline?: (compact: boolean) => ReactNode
  /** How many sections are on the card. */
  onCard: number
  activeTab: WizardTab
  onTabChange: (tab: WizardTab) => void
  /** The first tab's name and what is in it: finding and setting up what goes on the card. */
  contentLabel: string
  content: ReactNode
  style: ReactNode
  /** The live card; gets the classes of the place it takes. */
  stage: (className: string) => ReactNode
  missing: MissingField[]
  onGoToMissing: (missing: MissingField) => void
  isSaving: boolean
  onSave: () => void
  /** Which draft the page like GitHub's shows. */
  kind: "profile" | "repository"
}

/**
 * The editor's frame, for both kinds of card. The live card never leaves the screen: at the
 * right from a tablet up, over the editor on a phone. Beside it, what goes on the card and how
 * it looks; from 1280px up the list of what is already there has a column of its own, below
 * that it is a tab.
 */
export function WizardShell({
  title,
  isEditMode,
  outline,
  onCard,
  activeTab,
  onTabChange,
  contentLabel,
  content,
  style,
  stage,
  missing,
  onGoToMissing,
  isSaving,
  onSave,
  kind,
}: WizardShellProps) {
  const t = useTranslations("wizard.editor")
  const tShell = useTranslations("wizard.shell")
  const tFooter = useTranslations("wizard.footer")
  const router = useRouter()
  const wide = useMediaQuery("(min-width: 1280px)")
  // Until the card's page takes the place of this one, or this one is needed again.
  useDrawing(isSaving)
  const tabs: { id: WizardTab; label: string; count?: number }[] = [
    { id: "plugins", label: contentLabel },
    ...(outline && !wide ? [{ id: "order" as const, label: t("tabs.onCard"), count: onCard }] : []),
    { id: "style", label: t("tabs.style") },
  ]
  // On a wide screen the list is always there, so its tab gives way to the catalogue.
  const tab = tabs.some(({ id }) => id === activeTab) ? activeTab : "plugins"

  // Saving with something missing leads to it: a disabled button would only say no.
  const save = () => (missing[0] ? onGoToMissing(missing[0]) : onSave())
  const saveButton = (className?: string) => (
    <button type="button" onClick={save} disabled={isSaving} className={cn(BUTTON_PRIMARY_SM, className)}>
      {isSaving ? (
        <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
      )}
      {isSaving ? tFooter("generating") : isEditMode ? tFooter("saveSvg") : tFooter("createSvg")}
    </button>
  )

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <header className="flex h-16 flex-none items-center gap-2 border-b-2 border-foreground bg-card px-2 md:gap-3 md:px-4">
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className={BUTTON_ICON}
          aria-label={tShell("back")}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-lg leading-tight md:text-xl">{title}</h1>
        {/* On a phone the name needs the room; both are in the panel's account menu. */}
        <PreferencesMenu className="hidden md:inline-flex" />
        {onCard > 0 && (
          <GithubPreviewLink
            source={{ draft: kind }}
            className={cn(BUTTON_SECONDARY_SM, "flex-none max-md:w-11 max-md:px-0")}
          />
        )}
        <span className="hidden items-center gap-2 md:flex">
          <MissingMenu missing={missing} onGo={onGoToMissing} />
          {saveButton()}
        </span>
      </header>

      <div
        className={cn(
          "grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_340px] md:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_475px]",
          // From 1536px what the middle does not use goes to the card, up to a full-width one at
          // its real size.
          outline
            ? "xl:grid-cols-[264px_minmax(0,1fr)_475px] 2xl:grid-cols-[264px_minmax(0,1fr)_min(100vw-904px,890px)]"
            : "xl:grid-cols-[minmax(0,1fr)_600px] 2xl:grid-cols-[minmax(0,1fr)_min(100vw-640px,890px)]"
        )}
      >
        {outline && wide && (
          <aside aria-label={t("tabs.onCard")} className="flex min-h-0 flex-col border-r-2 border-foreground bg-card">
            <h2 className="flex h-[52px] flex-none items-center gap-2 border-b-2 border-foreground px-4 text-[15px] font-extrabold">
              {t("tabs.onCard")}
              <Count value={onCard} />
            </h2>
            <div className="min-h-0 flex-1 overflow-y-auto">{outline(true)}</div>
          </aside>
        )}

        {stage(
          cn(
            "row-start-1 border-foreground max-md:border-b-2 md:col-start-2 md:border-l-2",
            outline && "xl:col-start-3"
          )
        )}

        <main
          className={cn(
            "row-start-2 flex min-h-0 min-w-0 flex-col md:col-start-1 md:row-start-1",
            outline && "xl:col-start-2"
          )}
        >
          <div
            role="tablist"
            aria-label={tShell("configure")}
            className="flex h-[52px] flex-none items-stretch border-b-2 border-foreground bg-card px-1 md:px-3"
          >
            {tabs.map(({ id, label, count }) => (
              <button
                key={id}
                id={`editor-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={tab === id}
                aria-controls={`editor-panel-${id}`}
                onClick={() => onTabChange(id)}
                className={cn(
                  "relative flex items-center justify-center gap-2 whitespace-nowrap px-3 text-[15px] font-extrabold max-md:flex-1 md:px-4",
                  tab === id
                    ? "text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-1.5 after:rounded-t-full after:bg-pink-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
                {count !== undefined && <Count value={count} />}
              </button>
            ))}
          </div>
          {/* All stay mounted: coming back to the catalogue finds the search as it was left. */}
          {[
            { id: "plugins", panel: content },
            ...(outline && !wide ? [{ id: "order", panel: <Scroll>{outline(false)}</Scroll> }] : []),
            { id: "style", panel: <Scroll>{style}</Scroll> },
          ].map(({ id, panel }) => (
            <div
              key={id}
              id={`editor-panel-${id}`}
              role="tabpanel"
              aria-labelledby={`editor-tab-${id}`}
              className={cn("min-h-0 flex-1 flex-col", tab === id ? "flex" : "hidden")}
            >
              {panel}
            </div>
          ))}
        </main>
      </div>

      <footer className="flex flex-none items-center gap-2 border-t-2 border-foreground bg-card p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden">
        <MissingMenu missing={missing} onGo={onGoToMissing} />
        {saveButton("flex-1")}
      </footer>
    </div>
  )
}

/**
 * One page of the editor: scrolls on its own, so each keeps its place while hidden. It is
 * positioned to hold what is taken out of the flow inside it: an `sr-only` text far down the
 * page would stretch the whole document.
 */
export function Scroll({
  children,
  hidden,
  focusOnOpen,
}: {
  children: ReactNode
  hidden?: boolean
  /** Moves the focus to its title when it opens, or the keyboard stays on a page that is gone. */
  focusOnOpen?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focusOnOpen) ref.current?.querySelector<HTMLElement>("h2[tabindex]")?.focus({ preventScroll: true })
    // Once, when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={ref} className={cn("relative min-h-0 flex-1 overflow-y-auto overscroll-contain", hidden && "hidden")}>
      {children}
    </div>
  )
}

const Count = ({ value }: { value: number }) => (
  <span
    className={cn(
      "flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-[13px] font-extrabold",
      value > 0 ? "bg-cyan-300 text-[#14142b]" : "bg-muted text-muted-foreground"
    )}
  >
    {value}
  </span>
)
