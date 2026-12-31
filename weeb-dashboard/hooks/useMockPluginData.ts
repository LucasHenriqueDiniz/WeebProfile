"use client"

import { useState, useEffect, useMemo } from "react"
import { flattenSectionConfigs } from "@weeb/weeb-plugins/plugins/flatten-config"
import { PluginManager } from "@weeb/weeb-plugins/plugins/manager"

interface PluginConfig {
  enabled: boolean
  sections: string[]
  username?: string
  [key: string]: any
}

interface UseMockPluginDataProps {
  plugins: Record<string, PluginConfig | undefined>
  /** The card's style: the terminal reads other pictures. */
  style?: "default" | "terminal"
}

interface MockPluginData {
  [pluginName: string]: any
}

const NOTHING_YET: MockPluginData = {}

async function readMockData(pluginName: string, pluginConfig: PluginConfig, style?: string): Promise<any> {
  try {
    const plugin = PluginManager.getInstance().get(pluginName)
    if (!plugin) {
      console.warn(`Plugin "${pluginName}" not found`)
      return
    }
    // dev=true para dados mock + previewMode=true
    // As the generator hands it over: a section option may change what is read.
    const config = { style, ...flattenSectionConfigs(pluginName, pluginConfig) }
    const pluginData = await plugin.fetchData(config, true, undefined, true)
    if (!pluginData) console.warn(`[useMockPluginData] No data returned for ${pluginName}`)
    return pluginData
  } catch (error) {
    console.error(`[useMockPluginData] ❌ Error loading ${pluginName} mock data:`, error)
    // Adicionar ao data mesmo em erro para debug
    return { _error: String(error) }
  }
}

/**
 * Hook para buscar dados mockados dos plugins
 *
 * Usa os plugins diretamente com fetchData(..., dev=true) para obter dados mock
 * Funciona dinamicamente com qualquer plugin
 *
 * `loading` já é true no primeiro render com uma config nova, e `data` troca de uma vez
 * quando todos chegam: quem desenha nunca junta a config nova com os dados da anterior.
 */
export function useMockPluginData({ plugins, style }: UseMockPluginDataProps): {
  data: MockPluginData
  loading: boolean
} {
  const [loaded, setLoaded] = useState<{ key: string; data: MockPluginData } | null>(null)

  // Criar chave única baseada nas configurações dos plugins habilitados
  const pluginsKey = useMemo(() => {
    const enabledPlugins: Record<string, any> = {}
    for (const [pluginName, pluginConfig] of Object.entries(plugins)) {
      if (pluginConfig?.enabled) {
        enabledPlugins[pluginName] = pluginConfig
      }
    }
    // A drawing's settings change nothing of the data. Read anew for each of them, the card
    // would stand still for as long as a color is being dragged.
    return JSON.stringify([style, enabledPlugins], (key, value) => (key === "custom_fields" ? undefined : value))
  }, [plugins, style])

  useEffect(() => {
    let current = true
    const enabled = Object.entries(plugins).filter((entry): entry is [string, PluginConfig] => !!entry[1]?.enabled)
    void Promise.all(
      enabled.map(async ([name, config]) => [name, await readMockData(name, config, style)] as const)
    ).then((entries) => {
      if (current) setLoaded({ key: pluginsKey, data: Object.fromEntries(entries.filter(([, data]) => data)) })
    })
    return () => {
      current = false
    }
    // pluginsKey stands for the enabled part of `plugins`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pluginsKey])

  return { data: loaded?.data ?? NOTHING_YET, loading: loaded?.key !== pluginsKey }
}
