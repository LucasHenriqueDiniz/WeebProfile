import { useCallback, useEffect, useState } from "react"
import { KeyRound, Loader2 } from "lucide-react"
import { PLUGINS_METADATA, type PluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { STICKER, TILE } from "@/components/landing/sticker"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { useLocale, useTranslations } from "@/i18n/use-translations"
import { secretsApi, svgApi } from "@/lib/api/client"
import { pluginKeyRows, type PluginKeyRow } from "@/lib/config/plugin-keys"
import type { Svg } from "@/lib/db/schema"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { getPluginIcon } from "@/lib/plugin-icons"
import { useCardTitle } from "@/lib/plugins/card-title"
import { usePluginI18n } from "@/lib/plugins/i18n-helper"
import { publicRequiredFields } from "@/lib/plugins/required-fields"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { formatRelative } from "@/lib/utils/relative-time"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"

/** A plugin on the user's cards, or with a key saved, and what the account has of it. */
interface Platform {
  plugin: string
  /** Whose data the cards show: the public user name typed in the editor. */
  users: string[]
  cards: number
  keys: PluginKeyRow[]
}

const USER_FIELDS = ["username", "userId", "character", "owner", "repo"]

function platformsOf(svgs: Svg[], rows: PluginKeyRow[]): Platform[] {
  return Object.entries(PLUGINS_METADATA as unknown as Record<string, PluginMetadata>)
    .map(([plugin, meta]) => {
      const configs = svgs.flatMap((svg) => {
        const config = (svg.pluginsConfig as Record<string, Record<string, unknown>> | null)?.[plugin]
        const sections = config?.sections
        return config && config.enabled !== false && Array.isArray(sections) && sections.length > 0 ? [config] : []
      })
      const fields = publicRequiredFields(meta).filter((field) => USER_FIELDS.includes(field))
      const users = configs.map((config) =>
        fields
          .map((field) => config[field])
          .filter((value) => typeof value === "string" && value)
          .join("/")
      )
      return {
        plugin,
        users: [...new Set(users.filter(Boolean))],
        cards: configs.length,
        keys: rows.filter((row) => row.plugin === plugin && (!!row.updatedAt || configs.length > 0)),
      }
    })
    .filter(({ cards, keys }) => cards > 0 || keys.length > 0)
}

/**
 * The platforms on the user's cards with the keys saved for them. Keys used to show only inside
 * the editor, one plugin at a time, and nothing could remove one short of deleting the account.
 * Values never reach the browser: it is which keys exist and when they were saved.
 */
export function PlatformsPanel() {
  const t = useTranslations("settings.account.apiKeys")
  const tPlatforms = useTranslations("settings.platforms")
  const locale = useLocale()
  const { tWithFallback } = usePluginI18n()
  const { pluginName } = usePluginText()
  const { listPlugins } = useCardTitle()
  const { toast } = useToast()
  const refreshSecretsPresence = useWizardBootstrapStore((state) => state.refreshSecretsPresence)
  const [found, setFound] = useState<{ platforms: Platform[]; others: PluginKeyRow[] } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [confirming, setConfirming] = useState<PluginKeyRow | null>(null)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    try {
      const [{ secrets }, { svgs }] = await Promise.all([secretsApi.list(), svgApi.list()])
      const rows = pluginKeyRows(secrets, svgs)
      const platforms = platformsOf(svgs, rows)
      const shown = new Set(platforms.flatMap(({ keys }) => keys))
      setFound({ platforms, others: rows.filter((row) => !shown.has(row)) })
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const keyLabel = (row: PluginKeyRow) =>
    row.labelI18nKey ? tWithFallback(row.labelI18nKey.replace(/^plugins\./, ""), row.label) : row.label

  const remove = async () => {
    if (!confirming) return
    setRemoving(true)
    try {
      await secretsApi.remove(confirming.plugin, confirming.key)
      toast({ title: t("removed", { key: keyLabel(confirming), plugin: pluginName(confirming.plugin) }) })
      setConfirming(null)
      // The editor keeps its own list of saved keys: without the second read it went on
      // saying this one was there until the page was reloaded.
      await Promise.all([load(), refreshSecretsPresence()])
    } catch {
      toast({ title: t("removeFailed"), variant: "destructive" })
    } finally {
      setRemoving(false)
    }
  }

  return (
    <section className={cn(STICKER, "overflow-hidden")}>
      <div className="px-5 pb-4 pt-5">
        <h2 className="font-body text-[19px] font-extrabold">{tPlatforms("title")}</h2>
        <p className="mt-1 text-[15px] text-muted-foreground">{tPlatforms("description")}</p>
      </div>

      {loadFailed ? (
        <p className="px-5 pb-5 text-[15px] font-bold text-destructive">{t("loadFailed")}</p>
      ) : found === null ? (
        <ul aria-label={t("loading")} className="divide-y-2 divide-border border-t-2 border-border">
          {[0, 1, 2].map((row) => (
            <li key={row} className="flex animate-pulse items-center gap-3.5 px-5 py-4">
              <span className="h-10 w-10 rounded-xl bg-muted" />
              <span className="h-4 w-44 rounded bg-muted" />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <ul className="divide-y-2 divide-border border-t-2 border-border">
            {found.platforms.length === 0 && <li className="px-5 py-5 text-[15px] font-bold">{tPlatforms("empty")}</li>}
            {found.platforms.map(({ plugin, users, cards, keys }) => {
              const Icon = getPluginIcon(plugin) ?? KeyRound
              const category = pluginMeta(plugin)?.category
              return (
                <li key={plugin} className="px-5 py-3.5">
                  <div className="flex items-center gap-3.5">
                    <span className={cn(TILE, category ? CATEGORY_STYLE[category].sticker : "bg-muted")}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <p className="min-w-0 flex-1 leading-snug">
                      <span className="block text-[16px] font-extrabold">{pluginName(plugin)}</span>
                      <span className="block truncate text-[14px] text-muted-foreground">
                        {[...users, cards > 0 ? tPlatforms("onCards", { count: cards }) : t("unused")].join(" · ")}
                      </span>
                    </p>
                  </div>
                  {keys.map((row) => (
                    <div key={row.key} className="mt-1 flex min-h-11 items-center gap-2 pl-[54px] text-[14px]">
                      <KeyRound className="h-4 w-4 flex-none text-muted-foreground" aria-hidden />
                      <p className="min-w-0 flex-1 leading-snug">
                        <span className="font-bold">{keyLabel(row)}</span>{" "}
                        <span className={row.updatedAt ? "text-muted-foreground" : "font-bold"}>
                          ·{" "}
                          {row.updatedAt
                            ? t("savedAgo", { when: formatRelative(row.updatedAt, locale) }).toLowerCase()
                            : t("notConfigured").toLowerCase()}
                          {row.sharedWith.length > 0 &&
                            ` · ${t("sharedWith", { plugins: row.sharedWith.map(pluginName).join(", ") })}`}
                        </span>
                      </p>
                      {row.updatedAt && (
                        <Button variant="outline" size="sm" onClick={() => setConfirming(row)}>
                          {t("remove")}
                        </Button>
                      )}
                    </div>
                  ))}
                </li>
              )
            })}
          </ul>
          {found.others.length > 0 && (
            <p className="border-t-2 border-border px-5 py-4 text-[14px] text-muted-foreground">
              {tPlatforms("others", {
                plugins: listPlugins([...new Set(found.others.map(({ plugin }) => plugin))]),
              })}
            </p>
          )}
        </>
      )}

      <Dialog open={!!confirming} onOpenChange={(open) => !open && !removing && setConfirming(null)}>
        <DialogContent>
          {confirming && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {t("confirmTitle", { key: keyLabel(confirming), plugin: pluginName(confirming.plugin) })}
                </DialogTitle>
                <DialogDescription>
                  {confirming.usedBy > 0 ? t("confirmUsed", { count: confirming.usedBy }) : t("confirmUnused")}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirming(null)} disabled={removing}>
                  {t("cancel")}
                </Button>
                <Button variant="destructive" onClick={remove} disabled={removing}>
                  {removing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {removing ? t("removing") : t("confirm")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
