/**
 * `POST /drawing-values`: what a plugin's drawings can write, filled with one account's data,
 * for the editor to draw with. Only what `custom.values` or `customItems.values` give: never
 * a secret.
 */

import { EVERYTHING } from "@weeb/weeb-plugins/custom"
import { PluginManager } from "@weeb/weeb-plugins/plugins"
import { flattenSectionConfigs } from "@weeb/weeb-plugins/plugins/flatten-config"
import { withAppCredentials } from "../db/app-credentials.js"
import type { EssentialConfigs } from "../db/essential-configs.js"
import { readUserSecrets } from "../db/read-secrets.js"
import { essentialConfigFor } from "../renderer/plugin-config.js"
import { wireRuntime } from "../runtime.js"
import { log, scrubText } from "../utils/log.js"
import { json } from "../utils/response.js"
import { missingConfigBody, validateRequiredConfig } from "../validation/validate-required-config.js"
import type { Env } from "../worker.js"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)

/** A plugin's message without the secrets it may quote. */
function withoutSecrets(message: string, secrets: unknown): string {
  const values = isRecord(secrets) ? Object.values(secrets) : []
  return values.reduce<string>(
    (text, value) => (typeof value === "string" && value ? text.replaceAll(value, "[redacted]") : text),
    scrubText(message)
  )
}

export async function handleDrawingValues(request: Request, env: Env): Promise<Response> {
  wireRuntime(env)

  const body: unknown = await request.json().catch(() => undefined)
  if (!isRecord(body)) return json({ error: "Invalid JSON body" }, 400)

  const { userId, plugin: name } = body
  const plugin = typeof name === "string" ? PluginManager.getInstance().get(name) : undefined
  const custom = plugin?.custom
  const items = plugin?.customItems
  if (!plugin || !(custom || items)) return json({ error: "This plugin has no Custom section" }, 400)
  if (!isRecord(body.config)) return json({ error: "config is required" }, 400)

  let stored: EssentialConfigs = {}
  if (typeof userId === "string" && userId) {
    const secrets = await readUserSecrets(env, userId)
    if (!secrets.ok) return secrets.response
    stored = secrets.configs
  }
  const essentialConfigs = withAppCredentials(stored, env)
  log.info("drawing_values.request", { plugin: plugin.name })

  let essentialConfig: unknown
  try {
    // The config that makes the plugin fetch everything a drawing can write: every section,
    // as many items as are drawn and the pages of the favorites, or every one of its items
    const asked = {
      ...flattenSectionConfigs(plugin.name, body.config),
      enabled: true,
      style: "default",
      size: "half",
      sections: [],
      previewImages: false,
    }
    // `nonEssential` is the root as it was before, and would win over what fetchConfig set
    const widened = custom ? custom.fetchConfig(asked, EVERYTHING) : items!.fetchConfig(asked as never)
    const { nonEssential: _before, ...config } = widened as Record<string, any>

    const required = validateRequiredConfig({ [plugin.name]: config }, essentialConfigs)
    if (!required.isValid) {
      log.warn("generate.missing_config", { missing: required.missing })
      return json(missingConfigBody(required.missing), 400)
    }

    essentialConfig = essentialConfigFor(plugin.name, essentialConfigs, config)
    const data = await plugin.fetchData(config as never, false, essentialConfig as never)
    // Some plugins report a failure as data, as the renderer reads it
    const reported = (data as { _error?: unknown } | null | undefined)?._error
    if (typeof reported === "string" && reported) throw new Error(reported)

    const values = custom ? custom.values(config as never, data) : items!.values(config as never, data)
    return json({ values })
  } catch (error) {
    const reason = withoutSecrets(error instanceof Error ? error.message : String(error), essentialConfig)
    log.error("plugin.fetch_failed", { plugin: plugin.name, reason })
    return json({ error: reason }, 502)
  }
}
