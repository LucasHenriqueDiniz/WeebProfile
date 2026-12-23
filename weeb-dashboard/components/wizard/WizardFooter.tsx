"use client"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { AlertTriangle, Check } from "lucide-react"
import { motion } from "framer-motion"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginLabels } from "@/lib/plugins/field-label"
import { WizardNotice } from "./WizardNotice"

export interface WizardFooterProps {
  onFinish: () => void
  isSaving: boolean
  hasMissingEssential: boolean
  missingConfigs: Array<{ plugin: string; field: string; label: string }>
  canFinish: boolean
  /** Why it cannot finish, when it is not for want of a plugin. */
  cannotFinishReason?: string
  isEditMode?: boolean
  /** Compact mode: just the button + tooltip, for the header's action slot on desktop.
      No warning banner - that already exists once above the plugin list, and repeating it
      here was one of three places the same message showed up. */
  compact?: boolean
}

export function WizardFooter({
  onFinish,
  isSaving,
  hasMissingEssential,
  missingConfigs,
  canFinish,
  cannotFinishReason,
  isEditMode = false,
  compact = false,
}: WizardFooterProps) {
  const t = useTranslations("wizard.footer")
  const { pluginName, fieldLabel } = usePluginLabels()

  // O rotulo do botao e sempre a acao ("Criar SVG"/"Salvar SVG"), nunca o proprio aviso
  // de erro - antes o botao virava literalmente "Configuração incompleta"/"Habilite pelo
  // menos um plugin", parecendo uma barra de erro em vez de uma acao desabilitada com
  // motivo. O motivo agora só aparece na tooltip.
  const label = isSaving ? t("generating") : isEditMode ? t("saveSvg") : t("createSvg")
  const isDisabled = isSaving || hasMissingEssential || !canFinish
  const disabledReason = hasMissingEssential
    ? t("incompleteConfig")
    : !canFinish
      ? (cannotFinishReason ?? t("enablePlugin"))
      : undefined

  const button = (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={compact ? undefined : "w-full"}>
            {/* Disabled usa outline neutro — "secondary" e rosa neste tema e fazia a acao
                principal parecer um botao destrutivo/de erro. */}
            <Button
              onClick={onFinish}
              disabled={isDisabled}
              variant={isDisabled ? "outline" : "default"}
              size={compact ? "sm" : "lg"}
              className={cn(compact ? "" : "w-full", isDisabled && "text-muted-foreground")}
            >
              {isSaving ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
                />
              ) : isDisabled ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              {label}
            </Button>
          </div>
        </TooltipTrigger>
        {disabledReason && (
          <TooltipContent side="bottom" className="max-w-sm">
            {hasMissingEssential && missingConfigs.length > 0 ? (
              <div className="space-y-2">
                <p className="font-semibold text-sm">{t("missingConfigs.title")}</p>
                <ul className="text-xs space-y-1 list-disc list-inside">
                  {missingConfigs.slice(0, 5).map((missing, idx) => (
                    <li key={idx}>
                      <span className="font-medium">{pluginName(missing.plugin)}</span>:{" "}
                      {fieldLabel(missing.plugin, missing.field)}
                    </li>
                  ))}
                  {missingConfigs.length > 5 && (
                    <li className="text-muted-foreground">
                      + {missingConfigs.length - 5} {t("missingConfigs.more")}
                    </li>
                  )}
                </ul>
              </div>
            ) : (
              <p className="text-sm">{disabledReason}</p>
            )}
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  )

  if (compact) return button

  return (
    <div>
      {hasMissingEssential && missingConfigs.length > 0 && (
        <WizardNotice
          className="mb-2"
          title={`${missingConfigs.length} ${
            missingConfigs.length === 1 ? t("missingConfigs.singular") : t("missingConfigs.plural")
          }`}
        >
          {t("missingConfigs.fillRequired")}
        </WizardNotice>
      )}
      {button}
    </div>
  )
}
