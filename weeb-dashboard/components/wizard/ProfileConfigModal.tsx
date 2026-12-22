"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/hooks/useAuth"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2, AlertCircle, CheckCircle2, XCircle } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { profileApi, ApiException } from "@/lib/api"
import { getMissingEssentialConfigs, getPluginEssentialConfigKeys } from "@/lib/config/plugin-essential-configs"
import type { EssentialConfigs } from "@/lib/db/types"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { usePluginI18n } from "@/lib/plugins/i18n-helper"
import { useTranslations } from "@/i18n/use-translations"

interface ProfileConfigModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  enabledPlugins: string[] // Lista de plugins habilitados
  onSave: () => void
}

export function ProfileConfigModal({ open, onOpenChange, enabledPlugins, onSave }: ProfileConfigModalProps) {
  const { user } = useAuth()
  const { toast } = useToast()
  const { tWithFallback } = usePluginI18n()
  const t = useTranslations("wizard.profile")
  const tRequired = useTranslations("wizard.plugins.requiredFields")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<{
    username?: string
    essentialConfigs?: EssentialConfigs
  }>({})
  const [configStatus, setConfigStatus] = useState<Record<string, Record<string, boolean>>>({})

  useEffect(() => {
    if (open) {
      fetchProfile()
    }
  }, [open])

  const fetchProfile = async () => {
    try {
      setLoading(true)

      // Buscar perfil e essential configs separadamente
      const [profileData, essentialConfigsData] = await Promise.all([
        profileApi.get(),
        profileApi.getEssentialConfigs(enabledPlugins),
      ])

      setProfile({
        username: profileData.profile?.username || user?.user_metadata?.user_name || "",
        essentialConfigs: (essentialConfigsData.essentialConfigs || {}) as EssentialConfigs,
      })
      // ConfigStatus indica apenas se está configurado (sem valores)
      setConfigStatus(essentialConfigsData.essentialConfigs || {})
    } catch (error) {
      console.error("Error fetching profile:", error)
      toast({
        title: t("loadErrorTitle"),
        description: t("loadError"),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    // Validar campos obrigatórios
    const missingConfigs = getMissingEssentialConfigs(enabledPlugins, profile.essentialConfigs || {})

    if (missingConfigs.length > 0) {
      const missingFieldsList = missingConfigs
        .map(({ pluginName, missingKeys }) => missingKeys.map((key) => `${pluginName}.${key.key}`).join(", "))
        .join(", ")

      toast({
        title: tRequired("title"),
        description: `${tRequired("fillAllDescription")}: ${missingFieldsList}`,
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      await profileApi.update({
        username: profile.username,
        essentialConfigs: profile.essentialConfigs || {},
      })

      toast({
        title: t("updatedTitle"),
        description: t("updatedDescription"),
      })

      onSave()
      onOpenChange(false)
    } catch (error) {
      console.error("Error saving profile:", error)
      const errorMessage =
        error instanceof ApiException ? error.data.message || error.data.error || error.message : t("saveError")

      const isNetworkError =
        errorMessage.toLowerCase().includes("network") ||
        errorMessage.toLowerCase().includes("fetch") ||
        errorMessage.toLowerCase().includes("failed")

      toast({
        title: t("saveErrorTitle"),
        description: isNetworkError ? t("checkConnection", { error: errorMessage }) : errorMessage,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  // Obter campos necessários baseado nos plugins habilitados
  const requiredConfigs = enabledPlugins.flatMap((pluginName) => {
    const keys = getPluginEssentialConfigKeys(pluginName)
    return keys.map((keyDef) => ({ pluginName, keyDef }))
  })

  // Função para atualizar um essentialConfig específico
  const updateEssentialConfig = (pluginName: string, key: string, value: string) => {
    setProfile((prev) => ({
      ...prev,
      essentialConfigs: {
        ...(prev.essentialConfigs || {}),
        [pluginName]: {
          ...(prev.essentialConfigs?.[pluginName] || {}),
          [key]: value,
        },
      },
    }))
  }

  // Verificar se um essentialConfig está configurado
  const isConfigSet = (pluginName: string, key: string): boolean => {
    return configStatus[pluginName]?.[key] === true
  }

  // Obter valor local (apenas o que o usuário digitou, não o valor salvo)
  const getLocalValue = (pluginName: string, key: string): string => {
    return profile.essentialConfigs?.[pluginName]?.[key] || ""
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {/* Username (sempre visível) */}
            <div className="space-y-2">
              <Label htmlFor="username">{t("username")}</Label>
              <Input
                id="username"
                value={profile.username || ""}
                onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                placeholder={t("usernamePlaceholder")}
                className="font-mono"
              />
            </div>

            {/* Essential Configs por Plugin */}
            {requiredConfigs.length > 0 && (
              <>
                <Separator />
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold">{t("keysTitle")}</h3>

                  {enabledPlugins.map((pluginName) => {
                    const keys = getPluginEssentialConfigKeys(pluginName)
                    if (keys.length === 0) return null

                    // Get plugin metadata for i18n
                    const pluginMetadata = PLUGINS_METADATA[pluginName as keyof typeof PLUGINS_METADATA] as any

                    return (
                      <div key={pluginName} className="space-y-3 p-3 border rounded-md">
                        <h4 className="text-sm font-medium">
                          {pluginMetadata?.i18nKey?.displayName
                            ? tWithFallback(
                                pluginMetadata.i18nKey.displayName.replace(/^plugins\./, ""),
                                pluginMetadata?.displayName || pluginName
                              )
                            : pluginMetadata?.displayName || pluginName}
                        </h4>
                        {keys.map((keyDef) => {
                          const isSet = isConfigSet(pluginName, keyDef.key)
                          const localValue = getLocalValue(pluginName, keyDef.key)
                          const showValue = localValue.length > 0 // Mostrar apenas se usuário digitou algo

                          const essentialConfigMeta = pluginMetadata?.essentialConfigKeysMetadata?.find(
                            (meta: any) => meta.key === keyDef.key
                          )

                          // Get translated values
                          const configLabel = essentialConfigMeta?.i18nKey?.label
                            ? tWithFallback(essentialConfigMeta.i18nKey.label.replace(/^plugins\./, ""), keyDef.label)
                            : keyDef.label
                          const configDescription =
                            keyDef.description && essentialConfigMeta?.i18nKey?.description
                              ? tWithFallback(
                                  essentialConfigMeta.i18nKey.description.replace(/^plugins\./, ""),
                                  keyDef.description
                                )
                              : keyDef.description
                          const configPlaceholder =
                            keyDef.placeholder && essentialConfigMeta?.i18nKey?.placeholder
                              ? tWithFallback(
                                  essentialConfigMeta.i18nKey.placeholder.replace(/^plugins\./, ""),
                                  keyDef.placeholder
                                )
                              : keyDef.placeholder

                          return (
                            <div key={keyDef.key} className="space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Label htmlFor={`${pluginName}-${keyDef.key}`}>
                                    {configLabel} <span className="text-destructive">*</span>
                                  </Label>
                                  {isSet && (
                                    <Badge variant="outline" className="text-xs gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-green-600" />
                                      {t("connected")}
                                    </Badge>
                                  )}
                                  {!isSet && (
                                    <Badge variant="outline" className="text-xs gap-1 border-yellow-300">
                                      <XCircle className="w-3 h-3 text-yellow-600" />
                                      {t("notConnected")}
                                    </Badge>
                                  )}
                                </div>
                                {keyDef.helpUrl && (
                                  <a
                                    href={keyDef.helpUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-primary hover:underline"
                                  >
                                    {t("howToGet")}
                                  </a>
                                )}
                              </div>

                              <Input
                                id={`${pluginName}-${keyDef.key}`}
                                type={keyDef.type}
                                value={showValue ? localValue : ""}
                                onChange={(e) => updateEssentialConfig(pluginName, keyDef.key, e.target.value)}
                                placeholder={
                                  isSet
                                    ? t("changePlaceholder")
                                    : configPlaceholder || t("fieldPlaceholder", { field: keyDef.key })
                                }
                                className="font-mono"
                              />
                              {isSet && !showValue && (
                                <p className="text-xs text-muted-foreground">{t("alreadySet")}</p>
                              )}

                              {configDescription && (
                                <p className="text-xs text-muted-foreground">{configDescription}</p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            {requiredConfigs.length > 0 && (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-md flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  {t.rich("requiredHint", { mark: (mark) => <span className="text-destructive">{mark}</span> })}
                </p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t("saving")}
              </>
            ) : (
              t("save")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
