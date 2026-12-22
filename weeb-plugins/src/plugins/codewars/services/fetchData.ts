/**
 * Serviço de fetch de dados do Codewars
 *
 * API: https://www.codewars.com/api/v1/users/{username}
 * Documentação: https://dev.codewars.com/
 */

import type { CodewarsConfig, CodewarsData, CodewarsKata, CodewarsLanguage } from "../types"
import { getMockCodewarsData } from "./mock-data"
import { fetchJson } from "../../shared/utils/api"
import { ApiError, upstreamFailure } from "../../shared/utils/errors"

const CODEWARS_API_BASE = "https://www.codewars.com/api/v1"

/**
 * Resposta da API do Codewars - User Info
 */
interface CodewarsUserResponse {
  username: string
  name?: string
  honor: number
  clan?: string
  leaderboardPosition?: number
  skills?: string[]
  ranks: {
    overall?: {
      rank: number
      name: string
      color: string
      score: number
    }
    languages: Record<
      string,
      {
        rank: number
        name: string
        color: string
        score: number
      }
    >
  }
  codeChallenges: {
    totalAuthored: number
    totalCompleted: number
  }
}

/**
 * Resposta da API do Codewars - Completed Kata
 */
interface CodewarsCompletedKataResponse {
  totalPages: number
  totalItems: number
  data: Array<{
    id: string
    name: string
    slug: string
    completedAt: string
    completedLanguages: string[]
  }>
}

/**
 * Resposta da API do Codewars - Kata. `rank` fields are null while the kata is in beta.
 */
interface CodewarsKataResponse {
  rank?: { id: number | null; name: string | null; color: string | null }
}

/** Kata the completed list may show, the most the option takes. */
const MAX_KATA = 50

/**
 * Kata asked for at a time: a Worker opens six connections, and a request that waits for one
 * waits with its own timeout running.
 */
const KATA_AT_A_TIME = 6

/** Time for the kyu of all the kata. 50 of them take about 3 s. */
const KYU_BUDGET_MS = 10_000

/**
 * The kata's kyu ("6 kyu"), which only the kata's own page of the API has: the completed list
 * does not bring it. Undefined when it has none (a kata in beta), when the request fails or
 * when there is no time left for it, since a card should not be lost for it.
 */
async function fetchKataRank(id: string, timeLeft: number): Promise<string | undefined> {
  if (timeLeft <= 0) return undefined
  try {
    const url = `${CODEWARS_API_BASE}/code-challenges/${encodeURIComponent(id)}`
    const kata = await fetchJson<CodewarsKataResponse>(url, { retries: 0, timeout: timeLeft })
    return kata.rank?.name ?? undefined
  } catch {
    return undefined
  }
}

/** The kyu of each kata, in the same order. */
async function fetchKataRanks(ids: string[]): Promise<Array<string | undefined>> {
  const deadline = Date.now() + KYU_BUDGET_MS
  const ranks = new Array<string | undefined>(ids.length)
  let next = 0
  const worker = async () => {
    while (next < ids.length) {
      const i = next++
      ranks[i] = await fetchKataRank(ids[i]!, deadline - Date.now())
    }
  }
  await Promise.all(Array.from({ length: KATA_AT_A_TIME }, worker))
  return ranks
}

/**
 * Busca dados do Codewars
 */
export async function fetchCodewarsData(config: CodewarsConfig, dev = false): Promise<CodewarsData> {
  if (dev) {
    return getMockCodewarsData()
  }

  if (!config.username || typeof config.username !== "string" || config.username.trim() === "") {
    throw new Error("Codewars username is required. Please configure your username in the plugin settings.")
  }

  const username = config.username.trim()

  try {
    // Buscar informações do usuário
    const userUrl = `${CODEWARS_API_BASE}/users/${encodeURIComponent(username)}`
    const userResponse = await fetchJson<CodewarsUserResponse>(userUrl)

    if (!userResponse) {
      throw new ApiError("Invalid response from Codewars API", 500, "Codewars")
    }

    // Buscar kata completados (limitado para performance). Only for the section that draws
    // them, which has nothing without them: a failure there fails the card, and never a card
    // that does not show the kata.
    let completedKata: CodewarsKata[] = []
    if (config.sections?.includes("completed_kata")) {
      const kataUrl = `${CODEWARS_API_BASE}/users/${encodeURIComponent(username)}/code-challenges/completed`
      const kataResponse = await fetchJson<CodewarsCompletedKataResponse>(kataUrl)

      if (!Array.isArray(kataResponse?.data)) {
        throw new Error("no list of completed kata in the answer")
      }
      // One request per kata, so only for the ones the card shows (CompletedKata's default).
      const shown = kataResponse.data.slice(0, Math.min(config.nonEssential?.completed_kata_max || 5, MAX_KATA))
      const ranks = await fetchKataRanks(shown.map((kata) => kata.id))
      completedKata = shown.map((kata, i) => ({
        name: kata.name,
        difficulty: ranks[i],
        completedAt: kata.completedAt,
      }))
    }

    // Processar rank
    const overallRank = userResponse.ranks?.overall
    const rank = {
      name: overallRank?.name || "Unranked",
      color: overallRank?.color || "#000000",
    }

    // Processar languages
    const languages: Record<string, CodewarsLanguage> = {}
    if (userResponse.ranks?.languages) {
      for (const [lang, langRank] of Object.entries(userResponse.ranks.languages)) {
        languages[lang] = {
          language: lang,
          score: langRank.score || 0,
        }
      }
    }

    return {
      rank,
      honor: userResponse.honor || 0,
      completedKata,
      languages,
      leaderboardPosition: userResponse.leaderboardPosition,
    }
  } catch (error) {
    console.error("[Codewars] Error fetching data:", error)

    if (error instanceof ApiError && error.statusCode === 404) {
      throw new Error(`Codewars user "${username}" not found`)
    }

    throw upstreamFailure("Codewars", error)
  }
}
