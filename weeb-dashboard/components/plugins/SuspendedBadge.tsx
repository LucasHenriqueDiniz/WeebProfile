"use client"

import { Clock, PauseCircle } from "lucide-react"
import { useTranslations } from "@/i18n/use-translations"
import { isComingSoon, isSuspended } from "@/lib/plugins/suspended"
import { cn } from "@/lib/utils"

/** The label and the reason of a suspended plugin, or null when it is not suspended. */
export function useSuspension(pluginId: string): { label: string; reason: string } | null {
  const t = useTranslations("pluginStatus")
  if (!isSuspended(pluginId)) return null
  return { label: t(isComingSoon(pluginId) ? "comingSoon" : "suspended"), reason: t(`reasons.${pluginId}`) }
}

/** "Suspended" or "Coming soon" pill for a plugin that cannot generate right now; the reason is its tooltip. */
export function SuspendedBadge({ pluginId, className }: { pluginId: string; className?: string }) {
  const suspension = useSuspension(pluginId)
  if (!suspension) return null
  const soon = isComingSoon(pluginId)
  const Icon = soon ? Clock : PauseCircle
  return (
    <span
      title={suspension.reason}
      className={cn(
        "inline-flex flex-none items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-bold text-[#14142b]",
        soon ? "bg-cyan-300" : "bg-amber-200",
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {suspension.label}
    </span>
  )
}

/** The reason in full, for places with room for a line of text. */
export function SuspendedReason({ pluginId, className }: { pluginId: string; className?: string }) {
  const suspension = useSuspension(pluginId)
  if (!suspension) return null
  return <p className={cn("text-[14px] font-bold text-foreground", className)}>{suspension.reason}</p>
}
