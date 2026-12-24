import { useRouter } from "@/src/compat/next-navigation"
import { useMemo, useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { useSvgStore } from "@/stores/svg-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { ApiException, svgApi } from "@/lib/api"
import { buildStyleUiConfig } from "@/lib/config/svg-config-helpers"
import { cardSaved, NEW_REPOSITORY } from "@/lib/unsaved"
import { useTranslations } from "@/i18n/use-translations"

interface UseRepositoryWizardControllerProps {
  isEditMode?: boolean
  editSvgId?: string
}

type MissingSecrets = ReturnType<typeof useWizardBootstrapStore.getState>["missingSecrets"]

const missingRepositoryKeys = (missingSecrets: MissingSecrets) =>
  missingSecrets
    .filter((missing) => missing.pluginName === "github_repo")
    .flatMap((missing) => missing.missingKeys.map((k) => ({ plugin: "github", field: k.key, label: k.label })))

export function useRepositoryWizardController({
  isEditMode = false,
  editSvgId,
}: UseRepositoryWizardControllerProps = {}) {
  const router = useRouter()
  const { toast } = useToast()
  const t = useTranslations("wizard.saveToast")
  const tRepository = useTranslations("wizard.repository")
  const [isSaving, setIsSaving] = useState(false)

  const {
    owner,
    repo,
    style,
    size,
    theme,
    hideTerminalEmojis,
    hideTerminalHeader,
    hideTerminalCommand,
    fontFamily,
    terminalHeaderText,
    customCss,
    customThemeColors,
    colorMode,
    sections,
    sectionConfigs,
    reset,
  } = useRepositoryWizardStore()

  // github_repo's secret presence is aliased server-side to "github" (see
  // functions/api/secrets/presence.ts), so this reflects the shared PAT automatically.
  const { missingSecrets } = useWizardBootstrapStore()
  const missingConfigs = useMemo(() => missingRepositoryKeys(missingSecrets), [missingSecrets])
  const hasMissingEssential = missingConfigs.length > 0

  const hasContent = !!(owner && repo)

  const handleFinish = async () => {
    if (!hasContent) {
      toast({
        title: t("incompleteTitle"),
        description: tRepository("missing"),
        variant: "destructive",
      })
      return
    }
    setIsSaving(true)
    // The editor opens before the list of saved keys arrives, and until then none is missing.
    await useWizardBootstrapStore.getState().bootstrap()
    if (missingRepositoryKeys(useWizardBootstrapStore.getState().missingSecrets).length > 0) {
      setIsSaving(false)
      toast({
        title: t("missingConfigTitle"),
        description: tRepository("missingToken"),
        variant: "destructive",
      })
      return
    }

    try {
      const pluginsConfig = {
        github_repo: {
          enabled: true,
          sections,
          owner,
          repo,
          sectionConfigs,
        },
      }

      const uiConfig = buildStyleUiConfig(theme, {
        hideTerminalEmojis,
        hideTerminalHeader,
        hideTerminalCommand,
        fontFamily,
        terminalHeaderText,
        colorMode,
        // Repository cards have no animations toggle.
        animations: false,
        customThemeColors,
      })

      const autoName = `${owner}/${repo} Repository Card`

      const svgData: any = {
        name: autoName,
        entityType: "repository",
        artifactType: "repository_card",
        variant: "default",
        style,
        size,
        theme,
        customCss: customCss || null,
        pluginsConfig,
        pluginsOrder: "github_repo",
        uiConfig,
      }

      const data = isEditMode && editSvgId ? await svgApi.update(editSvgId, svgData) : await svgApi.create(svgData)
      const svgId = data.svg.id

      useSvgStore.getState().savedSvg(svgId)
      cardSaved(isEditMode && editSvgId ? editSvgId : NEW_REPOSITORY)

      try {
        const generateData = await svgApi.generate(svgId)

        if (generateData.success && generateData.svg?.storageUrl) {
          toast({
            title: t("doneTitle"),
            description: t(isEditMode ? "updatedDescription" : "createdDescription"),
          })
          if (!isEditMode) reset()
          router.push(`/dashboard/${svgId}?url=${encodeURIComponent(generateData.svg.storageUrl)}`)
        } else {
          if (!isEditMode) reset()
          router.push(`/dashboard/${svgId}`)
        }
      } catch (generateError: any) {
        if (!isEditMode) reset()
        console.error("Error generating repository card:", generateError)
        toast({
          title: t("savedTitle"),
          description: t("generationFailedDescription"),
        })
        router.push(`/dashboard/${svgId}`)
      }
    } catch (error) {
      console.error(`Error ${isEditMode ? "updating" : "creating"} repository card:`, error)
      const errorMessage =
        error instanceof ApiException
          ? error.data.message || error.data.error || error.message
          : error instanceof Error
            ? error.message
            : t(isEditMode ? "updateError" : "createError")
      toast({ title: t("errorTitle"), description: errorMessage, variant: "destructive" })
    } finally {
      setIsSaving(false)
    }
  }

  // Not memoized: a memo that skipped the theme, the sections or the language kept a handler
  // that saved the ones from when the repository was typed.
  const footerProps = {
    onFinish: handleFinish,
    isSaving,
    hasMissingEssential,
    missingConfigs,
    canFinish: hasContent,
    cannotFinishReason: tRepository("missing"),
  }

  return {
    hasContent,
    handleFinish,
    footerProps,
  }
}
