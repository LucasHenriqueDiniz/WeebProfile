"use client"

import { useEffect, useRef } from "react"
import { CUSTOM_SECTION } from "@weeb/weeb-plugins/custom"
import { loadDrawingValues, requestKey, useDrawingValuesStore } from "@/stores/drawing-values-store"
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

/**
 * Asks for the person's data of each plugin on the card that has a drawing, when the editor
 * opens and when the account of one changes (another username, another saved key).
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
}
