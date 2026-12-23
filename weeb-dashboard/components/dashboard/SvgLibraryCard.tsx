"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react"
import { BUTTON_COPY_SM, BUTTON_ICON, BUTTON_SECONDARY_SM, STICKER, TILE } from "@/components/landing/sticker"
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
 * How much of the card shows, the same for all so that a row of them lines up. A longer one is
 * cut with a fade; its page shows it whole.
 */
const PREVIEW_HEIGHT = 260

/** One saved card in the library: its image, what is in it, how it is doing, and copying it. */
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
  const visiblePlugins = plugins.slice(0, 4)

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
  const [cutOff, setCutOff] = useState(false)
  const width = svg.size === "full" ? 830 : 415
  const title = cardTitle(svg)

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.03, duration: 0.2 }}
      className={cn(STICKER, "flex flex-col overflow-hidden", svg.size === "full" && "sm:col-span-2")}
    >
      {/* The pointer's shortcut to what the title does. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        onClick={onView}
        className="relative cursor-pointer overflow-hidden border-b-2 border-foreground bg-paper p-3"
        style={{ height: PREVIEW_HEIGHT }}
      >
        <div className="mx-auto w-full" style={{ maxWidth: width }}>
          {hasImage ? (
            <img
              src={`${svg.storageUrl}?v=${cacheBuster}`}
              alt={title}
              className="block h-auto w-full"
              loading="lazy"
              onError={onImageError}
              onLoad={(event) => {
                setCutOff(event.currentTarget.getBoundingClientRect().height > PREVIEW_HEIGHT - 12)
                onImageLoad()
              }}
            />
          ) : (
            <div className="flex h-[232px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-foreground/40">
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
        {cutOff && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-paper to-transparent"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          <span className="flex flex-1 items-center gap-1">
            {visiblePlugins.map((plugin) => {
              const Icon = getPluginIcon(plugin)
              const category = pluginMeta(plugin)?.category
              return (
                <span
                  key={plugin}
                  title={pluginName(plugin)}
                  className={cn(
                    TILE,
                    "h-8 w-8 rounded-[10px]",
                    category ? CATEGORY_STYLE[category].sticker : "bg-muted"
                  )}
                >
                  {Icon ? <Icon className="h-4 w-4" /> : null}
                </span>
              )
            })}
            {plugins.length > visiblePlugins.length && (
              <span className="text-[14px] font-bold text-muted-foreground">
                +{plugins.length - visiblePlugins.length}
              </span>
            )}
          </span>
          <span className="flex items-center gap-1.5 text-[14px] text-muted-foreground">
            <span
              aria-hidden
              className={cn("h-2.5 w-2.5 rounded-full", STATUS_DOT[svg.status] ?? "bg-muted-foreground")}
            />
            <span className={cn("font-bold", failed ? "text-destructive" : "text-foreground")}>
              {t(`status.${status}`)}
            </span>
            {svg.lastGeneratedAt && !failed && (
              <span title={new Date(svg.lastGeneratedAt).toLocaleString(locale)}>
                · {formatRelative(svg.lastGeneratedAt, locale)}
              </span>
            )}
          </span>
        </div>

        <h3 className="mt-2.5 text-[18px] font-extrabold leading-tight">
          <button type="button" onClick={onView} className="rounded text-left hover:underline hover:underline-offset-4">
            {title}
          </button>
        </h3>
        <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-muted-foreground">{summary}</p>

        {failed && svg.lastError && (
          <p className="mt-3 flex gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-[14px] leading-snug text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
            <span className="line-clamp-3 whitespace-pre-line font-bold">{errorText(svg.lastError)}</span>
          </p>
        )}

        <div className="mt-auto flex items-center gap-2 pt-4">
          {keyRefused ? (
            <button type="button" className={cn(BUTTON_COPY_SM, "flex-1 bg-amber-300")} onClick={onEdit}>
              <KeyRound className="h-4 w-4" aria-hidden />
              {t("changeKey")}
            </button>
          ) : (
            <button type="button" className={cn(BUTTON_COPY_SM, "flex-1")} onClick={onCopyUrl}>
              <Copy className="h-4 w-4" aria-hidden />
              {t("copyMarkdown")}
            </button>
          )}
          <button
            type="button"
            className={cn(BUTTON_SECONDARY_SM, "w-11 px-0")}
            onClick={onEdit}
            aria-label={t("edit")}
            title={t("edit")}
          >
            <Pencil className="h-4 w-4" />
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
