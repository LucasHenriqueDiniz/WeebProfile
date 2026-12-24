"use client"

import { motion } from "framer-motion"
import { Copy, ExternalLink, KeyRound, Loader2, MoreHorizontal, Pencil, RefreshCw, Trash2 } from "lucide-react"
import { BUTTON_ICON, BUTTON_SECONDARY_SM, STICKER } from "@/components/landing/sticker"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useGenerationErrorText } from "@/hooks/useGenerationErrorText"
import { useLocale } from "@/i18n/use-translations"
import type { Svg } from "@/lib/db/schema"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { getPluginIcon } from "@/lib/plugin-icons"
import { useCardTitle } from "@/lib/plugins/card-title"
import { refusedKey } from "@/lib/plugins/generation-error"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { formatRelative } from "@/lib/utils/relative-time"

export const STATUS_DOT: Record<string, string> = {
  completed: "bg-emerald-500",
  generating: "bg-cyan-500 animate-pulse",
  pending: "bg-amber-500",
  failed: "bg-destructive",
}

interface SvgLibraryCardProps {
  svg: Svg
  index: number
  imageErrored: boolean
  onImageError: () => void
  onImageLoad: () => void
  onCopyUrl: () => void
  onView: () => void
  onEdit: () => void
  onForceGenerate: () => void
  onDelete: () => void
  isGenerating: boolean
  isDeleting: boolean
  t: (key: string, params?: Record<string, unknown>) => string
}

/**
 * The mat the card's image lies on, the same height for all so that a row of them lines up. A
 * long one runs off the bottom of it, a short one sits in the middle; its page shows it whole.
 */
const MAT_HEIGHT = 250

/**
 * One saved card in the library: its image, what is in it, how it is doing, and copying it. It
 * has one outline, its own: the mat's colour is what sets the image apart from the words.
 */
export function SvgLibraryCard({
  svg,
  index,
  imageErrored,
  onImageError,
  onImageLoad,
  onCopyUrl,
  onView,
  onEdit,
  onForceGenerate,
  onDelete,
  isGenerating,
  isDeleting,
  t,
}: SvgLibraryCardProps) {
  const locale = useLocale()
  const { cardTitle } = useCardTitle()
  const { pluginName, sectionName } = usePluginText()
  const errorText = useGenerationErrorText()
  // Whatever the status: a generation that failed, or has not finished, leaves the last good
  // image published, and it is what the README shows.
  const hasImage = svg.storageUrl && !imageErrored
  const cacheBuster = svg.lastGeneratedAt
    ? new Date(svg.lastGeneratedAt).getTime()
    : svg.updatedAt
      ? new Date(svg.updatedAt).getTime()
      : Date.now()

  const pluginsConfig = (svg.pluginsConfig ?? {}) as Record<
    string,
    { enabled?: boolean; sections?: string[] } | undefined
  >
  // pluginsOrder first, then any other plugin that draws something. SVGs saved before
  // the order was persisted have pluginsOrder null, and reading only that left their
  // rows with no plugin icons and no sections.
  const ordered = (svg.pluginsOrder || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
  const configured = Object.keys(pluginsConfig)
    .filter((p) => pluginsConfig[p]?.enabled !== false && (pluginsConfig[p]?.sections?.length ?? 0) > 0)
    .sort()
  const plugins = [...ordered, ...configured.filter((p) => !ordered.includes(p))]
  const category = pluginMeta(plugins[0] ?? "")?.category

  // The name comes from the plugins, so two cards of one plugin share it: the sections are
  // what tells them apart. The plugin's name goes before them only when there are several.
  const groups = plugins
    .map((plugin) => ({
      plugin,
      names: (pluginsConfig[plugin]?.sections ?? []).map((section) => sectionName(plugin, section)),
    }))
    .filter((group) => group.names.length > 0)
  const summary = groups
    .map(({ plugin, names }) => (groups.length > 1 ? `${pluginName(plugin)}: ${names.join(", ")}` : names.join(", ")))
    .join(" · ")

  const status =
    svg.status === "completed"
      ? "ready"
      : svg.status === "failed" || svg.status === "generating"
        ? svg.status
        : "pending"
  const failed = svg.status === "failed"
  const keyRefused = failed && !!refusedKey(svg.lastError)
  const width = svg.size === "full" ? 830 : 415
  const title = cardTitle(svg)

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.03, duration: 0.2 }}
      className={cn(STICKER, "flex flex-col overflow-hidden")}
    >
      {/* The pointer's shortcut to what the title does. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        onClick={onView}
        className={cn(
          "flex cursor-pointer flex-col overflow-hidden px-5 pt-5",
          category ? CATEGORY_STYLE[category].page : "bg-muted"
        )}
        style={{ height: MAT_HEIGHT }}
      >
        {hasImage ? (
          // `auto` margins centre it while it fits; taller than the mat, they are nothing.
          <div className="mx-auto mb-auto mt-auto w-full rounded-xl bg-paper p-2" style={{ maxWidth: width }}>
            <img
              src={`${svg.storageUrl}?v=${cacheBuster}`}
              alt={title}
              className="block h-auto w-full"
              loading="lazy"
              onError={onImageError}
              onLoad={onImageLoad}
            />
          </div>
        ) : (
          <div className="mb-5 flex flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-paper">
            {svg.status === "generating" ? (
              <Loader2 className="h-6 w-6 animate-spin text-foreground" />
            ) : (
              <ImagePlaceholder />
            )}
            <p className="text-[14px] font-bold text-muted-foreground">
              {svg.status === "generating" ? t("status.generating") : t("imageNotAvailable")}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-5 pb-4 pt-4">
        <h3 className="text-[18px] font-extrabold leading-tight">
          <button type="button" onClick={onView} className="rounded text-left hover:underline hover:underline-offset-4">
            {title}
          </button>
        </h3>
        {/* Two lines for what is on it or, when it stopped, for why: every card is as tall. */}
        {failed && svg.lastError ? (
          <p className="mt-1.5 line-clamp-2 min-h-[2.75em] text-[14px] font-bold leading-snug text-destructive">
            {errorText(svg.lastError)}
          </p>
        ) : (
          <p className="mt-1.5 line-clamp-2 min-h-[2.75em] text-[14px] leading-snug text-muted-foreground">{summary}</p>
        )}
        <p className="mt-3 flex items-center gap-1.5 text-[14px] text-muted-foreground">
          {plugins.slice(0, 5).map((plugin) => {
            const Icon = getPluginIcon(plugin)
            return Icon ? (
              <span key={plugin} title={pluginName(plugin)} className="mr-1">
                <Icon className="h-[18px] w-[18px]" />
              </span>
            ) : null
          })}
          <span className="ml-auto flex items-center gap-1.5">
            {/* A card that is fine says when it was updated; the state is for the others. */}
            {(status !== "ready" || !svg.lastGeneratedAt) && (
              <span
                className={cn("flex items-center gap-1.5 font-bold", failed ? "text-destructive" : "text-foreground")}
              >
                <span
                  aria-hidden
                  className={cn("h-2.5 w-2.5 rounded-full", STATUS_DOT[svg.status] ?? "bg-muted-foreground")}
                />
                {t(`status.${status}`)}
              </span>
            )}
            {svg.lastGeneratedAt && status === "ready" && (
              <span title={new Date(svg.lastGeneratedAt).toLocaleString(locale)}>
                {t("updated")} {formatRelative(svg.lastGeneratedAt, locale)}
              </span>
            )}
          </span>
        </p>

        <div className="mt-auto flex items-center gap-2 pt-3">
          {keyRefused ? (
            <button
              type="button"
              className={cn(BUTTON_SECONDARY_SM, "flex-1 bg-amber-300 text-[#14142b] hover:bg-amber-400")}
              onClick={onEdit}
            >
              <KeyRound className="h-4 w-4" aria-hidden />
              {t("changeKey")}
            </button>
          ) : (
            <button
              type="button"
              className={cn(BUTTON_SECONDARY_SM, "flex-1 hover:bg-cyan-400 hover:text-[#14142b]")}
              onClick={onCopyUrl}
            >
              <Copy className="h-4 w-4" aria-hidden />
              {t("copyShort")}
            </button>
          )}
          <button type="button" className={cn(BUTTON_SECONDARY_SM, "flex-1")} onClick={onEdit}>
            <Pencil className="h-4 w-4" aria-hidden />
            {t("edit")}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className={BUTTON_ICON} aria-label={t("moreActions")}>
                <MoreHorizontal className="h-5 w-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onView}>
                <ExternalLink />
                {t("view")}
              </DropdownMenuItem>
              {keyRefused && (
                <DropdownMenuItem onClick={onCopyUrl}>
                  <Copy />
                  {t("copyMarkdown")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={onForceGenerate} disabled={isGenerating || svg.status === "generating"}>
                {isGenerating ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                {t("forceGenerate")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onDelete}
                disabled={isDeleting}
                className="text-destructive focus:text-destructive"
              >
                {isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
                {t("delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </motion.article>
  )
}

const ImagePlaceholder = () => (
  <svg viewBox="0 0 48 32" aria-hidden className="h-8 w-12 text-muted-foreground">
    <rect x="1.5" y="1.5" width="45" height="29" rx="6" fill="none" stroke="currentColor" strokeWidth="3" />
    <path d="M9 12h18M9 20h30" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
)
