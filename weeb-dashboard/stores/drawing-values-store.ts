/**
 * The person's data for the Custom drawings, as the editor draws them: the sample's until
 * theirs arrive from POST /api/drawing-values. In memory only, never persisted or logged.
 */

import { useEffect } from "react"
import { create } from "zustand"
import { useShallow } from "zustand/react/shallow"
import type { DrawingValues } from "@weeb/weeb-plugins/custom"
import { PLUGINS_METADATA } from "@weeb/weeb-plugins/plugins/metadata"
import { apiPost } from "@/lib/api/client"
import { flattenSectionConfigs } from "@weeb/weeb-plugins/plugins/flatten-config"
import { readSampleValues } from "@/lib/preview/sample-values"

export type Status = "sample" | "loading" | "ready" | "failed"

export interface PluginValues {
  status: Status
  values: DrawingValues
  /** The plugin's own message. */
  problem?: string
}

interface Entry extends PluginValues {
  /** The values are the person's, not the sample's. */
  theirs: boolean
}

/** How long after the last key of a username it is asked for. */
export const RETYPE_MS = 800

/** Options that change what is counted, besides whose account it is. */
const COUNTED = ["favorite_languages_ignore_languages", "repositories_use_private"]

const NOTHING: Entry = { status: "sample", values: {}, theirs: false }

export const useDrawingValuesStore = create<{ plugins: Record<string, Entry> }>(() => ({ plugins: {} }))

/** What each plugin was last asked for. */
const wanted = new Map<string, string>()
const timers = new Map<string, ReturnType<typeof setTimeout>>()
const answers = new Map<string, DrawingValues>()
const running = new Map<string, Promise<DrawingValues>>()
const samples = new Map<string, DrawingValues>()

type Config = object

const put = (plugin: string, entry: Entry) =>
  useDrawingValuesStore.setState(({ plugins }) => ({ plugins: { ...plugins, [plugin]: entry } }))

const metadataOf = (plugin: string) => PLUGINS_METADATA[plugin as keyof typeof PLUGINS_METADATA] as any

/** What decides whose data it is and what is in it. Anything else only changes how a card looks. */
export function requestKey(plugin: string, config: Config): string {
  const flat = flattenSectionConfigs(plugin, config) as Record<string, unknown>
  const decides: string[] = [...(metadataOf(plugin)?.requiredFields ?? []), ...COUNTED]
  return JSON.stringify([
    plugin,
    ...decides.map((key) => {
      const value = flat[key]
      return typeof value === "string" ? value.trim() : (value ?? null)
    }),
  ])
}

/** The config without the drawing and its settings, which the data does not depend on. */
function withoutDrawing(config: Config): Record<string, unknown> {
  const {
    custom_svg: _svg,
    custom_fields: _fields,
    custom_own_fields: _own,
    sectionConfigs,
    ...rest
  } = config as Record<string, any>
  const { custom: _custom, ...others } = sectionConfigs ?? {}
  return { ...rest, ...(sectionConfigs ? { sectionConfigs: others } : {}) }
}

/** Puts the sample into an entry that has none of the person's values. */
async function showSample(plugin: string, config: Config) {
  try {
    const values = await readSampleValues(plugin, withoutDrawing(config))
    samples.set(plugin, values)
    const entry = useDrawingValuesStore.getState().plugins[plugin] ?? NOTHING
    if (!entry.theirs) put(plugin, { ...entry, values })
  } catch (error) {
    console.error(`Could not read the sample data of ${plugin}:`, error)
  }
}

function fetchValues(key: string, plugin: string, config: Config): Promise<DrawingValues> {
  let request = running.get(key)
  if (!request) {
    request = apiPost<{ values: DrawingValues }>("/api/drawing-values", { plugin, config: withoutDrawing(config) })
      .then(({ values }) => {
        answers.set(key, values)
        return values
      })
      .finally(() => running.delete(key))
    running.set(key, request)
  }
  return request
}

async function ask(plugin: string, key: string, config: Config) {
  try {
    const values = await fetchValues(key, plugin, config)
    // Another account was typed meanwhile
    if (wanted.get(plugin) === key) put(plugin, { status: "ready", values, theirs: true })
  } catch (error) {
    if (wanted.get(plugin) !== key) return
    const problem = error instanceof Error ? error.message : String(error)
    put(plugin, { status: "failed", values: samples.get(plugin) ?? {}, problem, theirs: false })
  }
}

export interface LoadOptions {
  /** Asks anew for what was already answered or had failed. */
  again?: boolean
  /** Something the plugin requires is not there: nothing is asked. */
  missing?: boolean
  /** Tells one saved key from another, like when each was saved: another one is another account. */
  secrets?: string
}

/** Asks once per plugin and account. A new account is asked for after the typing stops. */
export function loadDrawingValues(plugin: string, config: Config, { again, missing, secrets }: LoadOptions = {}) {
  const key = missing ? "" : requestKey(plugin, config) + (secrets ?? "")
  const before = wanted.get(plugin)
  if (!again && before === key) return
  wanted.set(plugin, key)
  clearTimeout(timers.get(plugin))
  if (again) answers.delete(key)

  const known = missing ? undefined : answers.get(key)
  if (known) return put(plugin, { status: "ready", values: known, theirs: true })

  const entry = useDrawingValuesStore.getState().plugins[plugin]
  // Asked again for the same account, what it had stays on the screen meanwhile
  const keep = again && !missing && before === key && entry?.theirs
  put(plugin, {
    status: missing ? "sample" : "loading",
    values: keep ? entry.values : (samples.get(plugin) ?? {}),
    theirs: !!keep,
  })
  void showSample(plugin, config)
  if (missing) return

  // The first time is when the editor opens; after that it is someone typing
  if (before === undefined || again) void ask(plugin, key, config)
  else {
    timers.set(
      plugin,
      setTimeout(() => void ask(plugin, key, config), RETYPE_MS)
    )
  }
}

export function useDrawingValues(plugin: string): PluginValues {
  const entry = useDrawingValuesStore((state) => state.plugins[plugin])
  const isNew = !entry
  useEffect(() => {
    if (isNew) void showSample(plugin, { username: metadataOf(plugin)?.exampleConfig?.username })
  }, [plugin, isNew])
  return entry ?? NOTHING
}

/** The values that are the person's, by plugin: what the card on the stage draws instead of the sample's. */
export function usePersonValues(): Record<string, DrawingValues> {
  return useDrawingValuesStore(
    useShallow((state) =>
      Object.fromEntries(
        Object.entries(state.plugins)
          .filter(([, entry]) => entry.theirs)
          .map(([plugin, entry]) => [plugin, entry.values])
      )
    )
  )
}

/** For tests: as if the page had just been loaded. */
export function resetDrawingValues() {
  timers.forEach(clearTimeout)
  for (const map of [wanted, timers, answers, running, samples]) map.clear()
  useDrawingValuesStore.setState({ plugins: {} })
}
