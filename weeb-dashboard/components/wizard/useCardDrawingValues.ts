"use client"

import { useEffect, useMemo, useRef } from "react"
import { CUSTOM_SECTION } from "@weeb/weeb-plugins/custom"
import { readItems, readOption } from "@weeb/weeb-plugins/plugins/websites/items"
import { flattenSectionConfigs } from "@weeb/weeb-plugins/plugins/flatten-config"
import { loadDrawingValues, requestKey, useDrawingValuesStore } from "@/stores/drawing-values-store"
import { loadSitePages, siteKeys } from "@/stores/site-pages-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { selectMissingConfigs } from "@/stores/wizard-selectors"
import { useWizardStore } from "@/stores/wizard-store"

/** What a request for a plugin's data depends on, besides its config. */
export function drawingRequest(
  plugin: string,
  {
    plugins,
    missingSecrets,
    secretsPresence,
  }: {
    plugins: Parameters<typeof selectMissingConfigs>[0]["plugins"]
    missingSecrets: Parameters<typeof selectMissingConfigs>[1]["missingSecrets"]
    secretsPresence: Record<string, unknown>
  }
) {
  return {
    missing: selectMissingConfigs({ plugins, pluginsOrder: [plugin] }, { missingSecrets }).length > 0,
    secrets: JSON.stringify(secretsPresence[plugin] ?? {}),
  }
}

/** The sites of a Websites card that draws each one, or null. */
export function drawnSites(config: { sections: string[] } | undefined) {
  if (!config?.sections.includes("websites")) return null
  const flat = flattenSectionConfigs("websites", config)
  const variant = readOption<string>(flat, "websites_variant", "grid")
  return variant === "banner" || variant === "pill" ? readItems(flat) : null
}

/**
 * Asks for the person's data of each plugin on the card that has a drawing, when the editor
 * opens and when the account of one changes (another username, another saved key). For a
 * Websites card that draws each site, asks what their pages say when an address changes.
 */
export function useCardDrawingValues(onCard: string[]) {
  const plugins = useWizardStore((state) => state.plugins)
  const { initialized, secretsPresence, missingSecrets } = useWizardBootstrapStore()

  const requests = onCard
    .filter((name) => plugins[name]!.sections.includes(CUSTOM_SECTION))
    .map((name) => ({ name, ...drawingRequest(name, { plugins, missingSecrets, secretsPresence }) }))
  const signature = JSON.stringify(
    requests.map((each) => [each.name, each.missing, each.secrets, requestKey(each.name, plugins[each.name]!)])
  )

  const opened = useRef(new Set<string>())
  useEffect(() => {
    // Before the list of saved keys arrives, nothing is known to be missing
    if (!initialized) return
    for (const { name, missing, secrets } of requests) {
      // One that failed the last time the editor was open is tried once more
      const again = !opened.current.has(name) && useDrawingValuesStore.getState().plugins[name]?.status === "failed"
      opened.current.add(name)
      loadDrawingValues(name, plugins[name]!, { again, missing, secrets })
    }
    // The signature stands for what decides the requests.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized, signature])

  const websites = onCard.includes("websites") ? plugins.websites : undefined
  // Reading an uploaded picture takes a moment, and the editor renders on every key
  const { sites, addresses } = useMemo(() => {
    const sites = drawnSites(websites)
    return { sites, addresses: sites && siteKeys(sites) }
  }, [websites])
  const asked = useRef(false)
  useEffect(() => {
    // Before then the card may not be the saved one yet
    if (!initialized || !sites) return
    // The first time the editor asks, one that failed before is tried once more
    loadSitePages(sites, { again: !asked.current })
    asked.current = true
    // The addresses stand for what decides the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized, addresses])
}
