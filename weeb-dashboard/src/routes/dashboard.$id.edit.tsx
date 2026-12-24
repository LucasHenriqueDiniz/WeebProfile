import { useEffect, useRef, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { useParams } from "@/src/compat/next-navigation"
import { useAuth } from "@/hooks/useAuth"
import { Wizard, type OpenAt } from "@/components/wizard/Wizard"
import { RepositoryWizard } from "@/components/wizard/RepositoryWizard"
import { ResumeDialog } from "@/components/wizard/ResumeDialog"
import { useWizardStore } from "@/stores/wizard-store"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { couldNotRead, useSvgStore } from "@/stores/svg-store"
import { useUnsaved } from "@/hooks/useUnsaved"
import { useWizardBootstrap } from "@/hooks/useWizardBootstrap"
import { getPluginMetadata } from "@weeb/weeb-plugins/plugins/metadata"
import { refusedKey } from "@/lib/plugins/generation-error"
import { accountKeys } from "@/lib/plugins/required-fields"
import type { Svg } from "@/lib/db/schema"
import { PROFILE_EDITOR, REPOSITORY_EDITOR, stopFollowing } from "@/lib/unsaved"
import LoadFailed from "@/components/loading/LoadFailed"
import PageWaiting from "@/components/loading/PageWaiting"
import { readSectionConfigs, readStyleUiConfig } from "@/lib/config/svg-config-helpers"
import { useTranslations } from "@/i18n/use-translations"

export default function EditSvgPage() {
  const tRoot = useTranslations()
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const { getSvg } = useSvgStore()
  useWizardBootstrap()
  const svgId = params.id as string

  // Set only after the SVG is in the wizard store, and the wizard mounts only then.
  //
  // The wizard used to mount as soon as auth finished and reset the store from its
  // own mount effect, while this page loaded the SVG into the store on a 100ms timer.
  // Whenever Clerk took longer than that -- any direct open or reload of this URL --
  // the load landed first and the reset wiped it: the editor came up as an empty
  // "Novo SVG", and enabling a plugin and saving would have overwritten the SVG.
  const [entityType, setEntityType] = useState<string | null>(null)
  // The key the card stopped over: the editor opens on it.
  const [openAt, setOpenAt] = useState<OpenAt | undefined>()
  const [failed, setFailed] = useState(false)
  const requestedIdRef = useRef<string | null>(null)
  const {
    resetForEdit,
    setBasicInfo,
    setPluginConfig,
    setStyle,
    setSize,
    setTheme,
    setHideTerminalEmojis,
    setHideTerminalHeader,
    setHideTerminalCommand,
    setFontFamily,
    setColorMode,
    setCustomThemeColors,
    setTerminalHeaderText,
    setAnimations,
    setCustomCss,
    reorderPlugins,
  } = useWizardStore()
  const { loadFromSvg: loadRepositoryFromSvg } = useRepositoryWizardStore()

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.push("/login")
      return
    }

    // Once per SVG id: a second load would reset the store over the user's edits.
    if (!svgId || requestedIdRef.current === svgId) return
    requestedIdRef.current = svgId
    setEntityType(null)
    loadSvg().catch((error) => {
      console.error("Error loading SVG:", error)
      setFailed(true)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, svgId])

  const loadSvg = async () => {
    // getSvg answers from the cache while it is fresh and fetches otherwise. There is
    // no background refresh after a cache hit any more: re-applying the SVG resets
    // the store, which would throw away whatever the user changed in the meantime.
    const svg: Svg | null = await getSvg(svgId)
    if (svg) loadSvgData(svg)
    else if (couldNotRead(svgId)) setFailed(true)
    // The card's page is the one that says a card does not exist.
    else router.replace(`/dashboard/${svgId}`)
  }

  const loadSvgData = (svg: Svg) => {
    stopFollowing()
    const svgEntityType = (svg as any).entityType || "profile"
    const refused = svg.status === "failed" ? refusedKey(svg.lastError) : null
    setOpenAt(refused ? { ...refused, problem: tRoot(refused.textKey) } : undefined)

    if (svgEntityType === "repository") {
      loadRepositoryFromSvg(svg as any)
      setEntityType(svgEntityType)
      return
    }

    // Start from a clean store: no plugin enabled, nothing left from a draft or from
    // another SVG, then apply this SVG's config on top.
    resetForEdit(svg.id)
    setBasicInfo(svg.name, svg.id, false) // Usar ID como slug temporário
    setStyle(svg.style as "default" | "terminal")
    setSize(svg.size as "half" | "full")
    setTheme(svg.theme || "default")

    // Everything the wizard's save writes to ui_config. The save replaces ui_config
    // whole, so a setting not loaded here is erased from D1 by the next save.
    const saved = readStyleUiConfig((svg as any).uiConfig)
    setHideTerminalEmojis(saved.hideTerminalEmojis)
    setHideTerminalHeader(saved.hideTerminalHeader)
    setHideTerminalCommand(saved.hideTerminalCommand)
    setFontFamily(saved.fontFamily)
    setTerminalHeaderText(saved.terminalHeaderText)
    setColorMode(saved.colorMode)
    setAnimations(saved.animations)
    setCustomThemeColors(saved.customThemeColors)

    setCustomCss(svg.customCss || "")

    // Carregar plugins config
    // Format: { "github": { enabled: true, sections: [...], username: "..." }, ... }
    // Username now comes directly from svgs.plugins_config (no more plugin_config dependency)
    if (svg.pluginsConfig && typeof svg.pluginsConfig === "object") {
      const pluginsConfig = svg.pluginsConfig as Record<string, any>

      // Process plugins - username is now inside pluginsConfig[pluginName]
      Object.keys(pluginsConfig).forEach((pluginName) => {
        const pluginConfig = pluginsConfig[pluginName]
        if (pluginConfig && typeof pluginConfig === "object") {
          const activeSections = Array.isArray(pluginConfig.sections) ? pluginConfig.sections : []

          // Only the active sections, with options saved at the root of the plugin's
          // config too (cards written through the API), which the save would drop.
          const activeSectionConfigs = readSectionConfigs(pluginName, pluginConfig, activeSections)

          // An account's key is not the card's, whatever a card written through the API has.
          const notFields = ["enabled", "sections", "sectionConfigs", ...accountKeys(getPluginMetadata(pluginName))]

          setPluginConfig(pluginName, {
            enabled: pluginConfig.enabled === true,
            sections: activeSections,
            sectionConfigs: activeSectionConfigs, // Only include configs for active sections
            // Username and other requiredFields are now directly in pluginsConfig
            ...(pluginConfig.username && { username: pluginConfig.username }),
            // Include any other requiredFields that might be in the config
            ...Object.keys(pluginConfig).reduce(
              (acc, key) => {
                if (!notFields.includes(key) && pluginConfig[key]) {
                  acc[key] = pluginConfig[key]
                }
                return acc
              },
              {} as Record<string, any>
            ),
          })
        }
      })

      // Carregar ordem dos plugins.
      //
      // `selectEnabledPluginNames` deriva tudo de `pluginsOrder` -- um plugin
      // habilitado que não esteja nessa lista é invisível para o preview e para a
      // validação. E `resetForEdit` zera a ordem, então quando o SVG salvo não tem
      // `plugins_order` (as linhas mais antigas do banco têm NULL) o wizard abria
      // com preview vazio: "habilite pelo menos um plugin", com o plugin habilitado
      // ali do lado. Voltava a aparecer só ao mexer numa seção, porque aí o
      // togglePlugin insere o nome na ordem.
      //
      // Por isso a ordem salva é uma preferência, não a fonte da verdade: o que
      // manda é quais plugins estão habilitados na config.
      const ordemSalva = (svg.pluginsOrder || "")
        .split(",")
        .map((nome) => nome.trim())
        .filter(Boolean)

      const habilitados = Object.keys(pluginsConfig).filter((nome) => pluginsConfig[nome]?.enabled === true)

      reorderPlugins([
        ...ordemSalva.filter((nome) => habilitados.includes(nome)),
        ...habilitados.filter((nome) => !ordemSalva.includes(nome)),
      ])
    }

    setEntityType(svgEntityType)
  }

  const editor = entityType === "repository" ? REPOSITORY_EDITOR : PROFILE_EDITOR
  const unsaved = useUnsaved(svgId, entityType ? editor : null)

  if (failed) return <LoadFailed />

  // Until the SVG is in the store, so the wizard never mounts over an empty one.
  if (!entityType) {
    return <PageWaiting />
  }

  return (
    <>
      <ResumeDialog open={unsaved.offered} saved onContinue={unsaved.resume} onDiscard={unsaved.discard} />
      {entityType === "repository" ? (
        <RepositoryWizard key={unsaved.round} isEditMode={true} editSvgId={svgId} tokenProblem={openAt?.problem} />
      ) : (
        <Wizard key={unsaved.round} isEditMode={true} editSvgId={svgId} openAt={openAt} />
      )}
    </>
  )
}
