/**
 * The public templates as the API answers them, for who has no session. Kept for a minute, so
 * what the router reads on the way to a page (lib/loading/ready) is what the page opens with.
 *
 * As the API sends them, not as the pages use them: what turns one into the other brings the
 * metadata of every plugin, and this file is in what the whole site loads first.
 */

const KEPT_MS = 60_000
const kept = new Map<string, { at: number; data: unknown }>()

function keptAnswer<T>(path: string): T | null {
  const answer = kept.get(path)
  return answer && Date.now() - answer.at < KEPT_MS ? (answer.data as T) : null
}

async function read<T>(path: string): Promise<T> {
  const answer = keptAnswer<T>(path)
  if (answer) return answer
  const res = await fetch(path, { signal: AbortSignal.timeout?.(20_000) })
  // The status goes with it, as in ApiError: "there is none" is not "it did not answer".
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status })
  const data = (await res.json()) as T
  kept.set(path, { at: Date.now(), data })
  return data
}

const LIST = "/api/templates?public=true"
export interface ApiTemplates {
  templates?: unknown[]
}
export const fetchPublicTemplates = () => read<ApiTemplates>(LIST)
/** The list, when it was read a moment ago. */
export const keptPublicTemplates = () => keptAnswer<ApiTemplates>(LIST)

const one = (id: string) => `/api/templates/${id}`
/** One template as the API has it: its page reads more of it than a card does. */
export const fetchPublicTemplate = (id: string) => read<{ template: unknown }>(one(id))
export const keptPublicTemplate = (id: string) => keptAnswer<{ template: unknown }>(one(id))
