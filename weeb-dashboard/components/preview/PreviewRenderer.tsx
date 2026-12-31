"use client"

import { useMockPluginData } from "@/hooks/useMockPluginData"
import { drawingGap } from "@weeb/weeb-plugins/custom"
import { PluginManager } from "@weeb/weeb-plugins/plugins/manager"
import { animationBaseStyle, animationTimeline } from "@weeb/weeb-plugins/templates"
import { AnimatePresence, motion } from "framer-motion"
import React, { useEffect, useMemo, useRef, useState } from "react"
import { PreviewSvgContainer } from "./PreviewSvgContainer"
import { PluginErrorBoundary } from "./PluginErrorBoundary"
import { PreviewWaiting } from "./PreviewWaiting"

interface PluginConfig {
  enabled: boolean
  sections: string[]
  username?: string
  [key: string]: any
}

interface PreviewRendererProps {
  plugins: Record<string, PluginConfig | undefined> // Totalmente dinâmico
  pluginsOrder: string[]
  style: "default" | "terminal"
  size: "half" | "full"
  theme?: string
  hideTerminalEmojis?: boolean
  hideTerminalHeader?: boolean
  fontFamily?: string
  terminalHeaderText?: string
  customCss?: string
  customThemeColors?: Record<string, string>
  colorMode?: "fixed" | "auto"
  colorVariant?: "light" | "dark" // Which variant of an auto card to draw (no media query)
  width?: number // Largura fixa opcional (sobrescreve size)
  height?: number // Altura fixa opcional
  previewMode?: boolean // Quando true, componentes não devem renderizar links externos
  disableFadeIn?: boolean // Quando true, desativa a animação de fade-in das seções
  sectionTransition?: "fade" | "slide" // "slide" anima entrada/saída lateral (usa AnimatePresence); default "fade"
  // The card's own opt-in animations (ui_config.animations), played as the SVG will play
  // them. Never in previewMode, which shows cards at rest. Bumping the key replays them.
  animations?: boolean
  animationsReplayKey?: number
}

/**
 * Achatamento de sectionConfigs para o formato esperado pelos plugins
 * Transforma sectionConfigs[sectionId][optionKey] em optionKey no nível raiz
 */
function flattenSectionConfigs(pluginConfig: any): any {
  if (!pluginConfig?.sectionConfigs) {
    return pluginConfig
  }

  const { sectionConfigs, fields, ...rest } = pluginConfig
  const flattened: any = { ...rest }

  // Achatamento de sectionConfigs: sectionConfigs[sectionId][optionKey] -> optionKey
  if (sectionConfigs && typeof sectionConfigs === "object") {
    Object.values(sectionConfigs).forEach((sectionConfig: any) => {
      if (sectionConfig && typeof sectionConfig === "object") {
        Object.assign(flattened, sectionConfig)
      }
    })
  }

  // Adicionar fields também no nível raiz
  if (fields && typeof fields === "object") {
    Object.assign(flattened, fields)
  }

  return flattened
}

/**
 * Componente que renderiza plugins usando componentes React locais
 */
export function PreviewRenderer({
  plugins,
  pluginsOrder,
  style,
  size,
  theme,
  hideTerminalEmojis,
  hideTerminalHeader,
  fontFamily,
  terminalHeaderText,
  customCss,
  customThemeColors,
  colorMode,
  colorVariant,
  width: propWidth,
  height: propHeight,
  previewMode,
  disableFadeIn = false,
  sectionTransition = "fade",
  animations = false,
  animationsReplayKey = 0,
}: PreviewRendererProps) {
  const animate = animations && !previewMode
  const { data, loading } = useMockPluginData({ plugins })

  // Calcular largura: usar propWidth se fornecido, senão baseado no size
  const width = propWidth ?? (size === "half" ? 415 : 830)

  // Estado para armazenar plugins carregados
  const [activePluginsMap, setActivePluginsMap] = useState<Map<string, any>>(new Map())

  // Memoizar preparação de configs de plugins
  const preparedPluginsConfig = useMemo(() => {
    const configs: Record<string, any> = {}
    const gap = drawingGap(Object.values(plugins))
    // Preparar configs para TODOS os plugins habilitados, não apenas os que estão em pluginsOrder
    for (const [pluginName, pluginConfig] of Object.entries(plugins)) {
      if (pluginConfig?.enabled && pluginConfig.sections && pluginConfig.sections.length > 0) {
        // Achatamento de sectionConfigs para o formato esperado pelos plugins
        const flattenedConfig = flattenSectionConfigs(pluginConfig)
        configs[pluginName] = {
          style,
          size,
          theme,
          hideTerminalEmojis,
          ...flattenedConfig,
          enabled: pluginConfig.enabled,
          sections: pluginConfig.sections,
          // A drawing may show the https images of the sample data, and keeps away from its neighbours
          previewImages: true,
          drawingGap: gap,
        }
      }
    }

    return configs
  }, [plugins, style, size, theme, hideTerminalEmojis])

  // Carregar plugins ativos
  useEffect(() => {
    async function loadPlugins() {
      const manager = PluginManager.getInstance()
      // Filtrar plugins habilitados com seções
      const activePluginNames = Object.keys(preparedPluginsConfig).filter(
        (name) => preparedPluginsConfig[name]?.enabled && preparedPluginsConfig[name]?.sections?.length > 0
      )

      const map = new Map()
      for (const name of activePluginNames) {
        try {
          const plugin = manager.get(name)
          if (plugin) {
            map.set(name, plugin)
          }
        } catch (error) {
          console.error(`Failed to load plugin ${name}:`, error)
        }
      }
      setActivePluginsMap(map)
    }

    loadPlugins()
  }, [preparedPluginsConfig])

  // Renderizar plugins dinamicamente
  const drawing = useMemo(() => {
    // Pegar TODOS os plugins habilitados (não apenas os que estão em pluginsOrder)
    const allEnabledPlugins = Object.keys(preparedPluginsConfig).filter(
      (name) => preparedPluginsConfig[name]?.enabled && preparedPluginsConfig[name]?.sections?.length > 0
    )

    // Ordenar: plugins que estão em pluginsOrder primeiro (mantendo a ordem deles),
    // depois os outros em ordem alfabética
    const orderedPlugins = [
      ...pluginsOrder.filter((name) => allEnabledPlugins.includes(name)),
      ...allEnabledPlugins.filter((name) => !pluginsOrder.includes(name)).sort(),
    ]

    const components: React.ReactElement[] = []

    // One animation timeline across the card, as the generator builds it
    // (svg-generator react-renderer): each plugin's sections start after the previous
    // plugin's. Only plugins about to draw sections take a slot.
    const timelinePlugins = animate
      ? orderedPlugins.filter((name) => {
          const pluginData = (data as Record<string, any>)[name]
          return activePluginsMap.has(name) && pluginData && !pluginData._error
        })
      : []
    const timeline = animationTimeline(
      style,
      timelinePlugins.map((name) => preparedPluginsConfig[name]?.sections?.length ?? 0)
    )

    for (const pluginName of orderedPlugins) {
      const plugin = activePluginsMap.get(pluginName)
      const pluginConfig = preparedPluginsConfig[pluginName]
      const pluginData = (data as Record<string, any>)[pluginName]

      if (!plugin || !pluginConfig || !pluginConfig.enabled || !pluginData) {
        continue
      }

      // A failure reported as data (`_error`, set by useMockPluginData when fetchData
      // throws, or returned by AniList/Dev.to) is shown here, as the generator does in
      // react-renderer.tsx. The plugins no longer draw an error box of their own.
      if (typeof pluginData._error === "string" && pluginData._error) {
        components.push(
          <PluginErrorBoundary
            key={`${pluginName}-reported-error`}
            pluginName={pluginName}
            reportedError={pluginData._error}
          />
        )
        continue
      }

      try {
        // Adicionar previewMode ao pluginConfig para que componentes saibam que estão em preview
        const configWithPreviewMode = { ...pluginConfig, previewMode: previewMode || false }
        const rendered = (plugin as any).render(configWithPreviewMode, pluginData)

        // Check if rendered is a function (which would cause the error)
        if (typeof rendered === "function") {
          console.error(
            `[PreviewRenderer] ERROR: Plugin ${pluginName} returned a function instead of a React component!`
          )
          continue
        }

        // Sempre adicionar ao array - deixar o React decidir se é vazio
        // Componentes que retornam <></> ainda são válidos
        if (rendered === null || rendered === undefined) {
          continue
        }

        // Key estável: no modo "slide" precisa refletir o conteúdo (plugin + seções)
        // para que o AnimatePresence detecte troca de seção como saída/entrada; no
        // modo "fade" (comportamento original, usado no Hero/wizard) mantém a key
        // posicional para não alterar o comportamento existente.
        const stableKey =
          sectionTransition === "slide"
            ? `${pluginName}:${pluginConfig.sections.join(",")}`
            : `${pluginName}-${components.length}`
        components.push(
          <PluginErrorBoundary key={stableKey} pluginName={pluginName}>
            {animate ? (
              // The card's own animations replace the preview's fade-in.
              <div style={animationBaseStyle(timeline.bases[timelinePlugins.indexOf(pluginName)] ?? 0)}>{rendered}</div>
            ) : disableFadeIn ? (
              <div>{rendered}</div>
            ) : sectionTransition === "slide" ? (
              <motion.div
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              >
                {rendered}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: components.length * 0.2,
                }}
              >
                {rendered}
              </motion.div>
            )}
          </PluginErrorBoundary>
        )
      } catch (error) {
        console.error(`Error rendering plugin ${pluginName}:`, error)
      }
    }

    return { components, animationStep: animate ? timeline.step : undefined }
  }, [pluginsOrder, data, activePluginsMap, preparedPluginsConfig, disableFadeIn, sectionTransition, animate, style])

  // While the sample data of a change is read the card stays as it was, or it would blink on
  // every key typed in an option.
  const lastDrawing = useRef<typeof drawing | null>(null)
  useEffect(() => {
    if (!loading) lastDrawing.current = drawing
  }, [loading, drawing])
  const { components: renderedPlugins, animationStep } = loading ? (lastDrawing.current ?? drawing) : drawing

  if (loading && !lastDrawing.current?.components.length) return <PreviewWaiting width={width} />

  if (renderedPlugins.length === 0) {
    // Se não está carregando e não renderizou nada, pode ser que:
    // 1. Plugins não têm dados mock carregados
    // 2. Plugins não foram encontrados
    // 3. Plugins não têm seções ativas
    const enabledCount = Object.values(plugins).filter((p) => p?.enabled).length
    const withSections = Object.values(plugins).filter((p) => p?.enabled && p.sections?.length > 0).length

    // Debug information
    console.debug("[PreviewRenderer] No plugins rendered:", {
      enabledCount,
      withSections,
      plugins: Object.keys(plugins),
      pluginsOrder,
      dataKeys: Object.keys(data),
      activePluginsCount: activePluginsMap.size,
    })

    return null
  }

  // Only a floor, and by default none: the container measures the real content height.
  // The old estimate (at least 400px, or 200 per plugin) turned into the height of
  // short cards -- a 100px repository banner sat in a 400px box.
  const height = propHeight ?? 0

  return (
    <div className="w-full" style={{ width: `${width}px` }}>
      <PreviewSvgContainer
        width={width}
        height={height}
        size={size}
        style={style}
        theme={theme}
        hideTerminalEmojis={hideTerminalEmojis}
        hideTerminalHeader={hideTerminalHeader}
        fontFamily={fontFamily}
        terminalHeaderText={terminalHeaderText}
        customCss={customCss}
        customThemeColors={customThemeColors}
        colorMode={colorMode}
        colorVariant={colorVariant}
        plugins={plugins}
        animations={animationStep !== undefined ? { step: animationStep } : undefined}
      >
        {sectionTransition === "slide" ? (
          <AnimatePresence mode="popLayout" initial={false}>
            {renderedPlugins}
          </AnimatePresence>
        ) : (
          // A new key remounts the sections, which is what restarts CSS animations.
          <React.Fragment key={animate ? `animations-${animationsReplayKey}` : "static"}>
            {renderedPlugins}
          </React.Fragment>
        )}
      </PreviewSvgContainer>
    </div>
  )
}
