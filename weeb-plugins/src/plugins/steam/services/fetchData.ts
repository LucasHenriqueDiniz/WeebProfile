/**
 * Fetches data from Steam API
 */

import type { SteamConfig, SteamData, SteamGame, SteamPlayerSummary, SteamStatistics } from "../types"
import { getMockSteamData } from "./mock-data"
import { embedImageOrNull } from "../../../utils/image-to-base64"

// Each upstream call is bounded: they had none, so a hung API held the whole generation.
const STEAM_TIMEOUT_MS = 10_000

const STEAM_IMAGE_MAX_BYTES = 250_000

const STEAM_API_BASE = "https://api.steampowered.com"
const _STEAM_STORE_API = "https://store.steampowered.com/api"

export async function fetchSteamData(
  config: SteamConfig,
  dev: boolean,
  apiKey?: string,
  steamId?: string,
  previewMode = false
): Promise<SteamData> {
  // Em modo dev ou preview, retornar dados mock
  if (dev || previewMode) {
    const mockData = await getMockSteamData()

    // Em modo preview, manter URLs originais (não converter para base64)
    if (previewMode) {
      return mockData
    }

    // Converter URLs de imagens para base64 para que o Playwright possa carregá-las
    return (await convertImageUrlsToBase64(mockData, previewMode)) as SteamData
  }

  // The two are no longer the same kind of problem, so they no longer share a
  // message. steamId is the user's to provide; apiKey belongs to the deployment
  // and its absence is an operator error the user can do nothing about.
  if (!steamId) {
    throw new Error("Steam ID is required. Save it in the Steam plugin, in the editor of this card.")
  }
  if (!apiKey) {
    throw new Error("Steam is unavailable: the server has no Steam Web API key configured.")
  }

  // No try/catch on purpose. This used to fall back to the mock profile on any
  // error, which reached the generator as a success: a 403 or a 429 from Steam was
  // published over the user's last good card as "Weeb Profile" and its fake games.
  // A throw becomes a pluginErrors entry, and the dashboard then keeps the previous
  // SVG and records the reason in last_error.

  // Fetch player summary
  const playerSummaryResponse = await fetch(
    `${STEAM_API_BASE}/ISteamUser/GetPlayerSummaries/v0002/?key=${apiKey}&steamids=${steamId}`,
    { signal: AbortSignal.timeout(STEAM_TIMEOUT_MS) }
  )

  if (!playerSummaryResponse.ok) {
    throw new Error(`Steam API failed to fetch player summary: HTTP ${playerSummaryResponse.status}`)
  }

  const playerSummaryData = await playerSummaryResponse.json()
  const playerSummary: SteamPlayerSummary | undefined = playerSummaryData.response?.players?.[0]
  // Steam answers an unknown ID with 200 and an empty list.
  if (!playerSummary) {
    throw new Error("Steam account not found. Check the Steam ID in the Steam plugin, in the editor of this card.")
  }

  // Fetch owned games
  const gamesResponse = await fetch(
    `${STEAM_API_BASE}/IPlayerService/GetOwnedGames/v0001/?key=${apiKey}&steamid=${steamId}&include_appinfo=true&include_played_free_games=true`,
    { signal: AbortSignal.timeout(STEAM_TIMEOUT_MS) }
  )

  if (!gamesResponse.ok) {
    throw new Error(`Steam API failed to fetch owned games: HTTP ${gamesResponse.status}`)
  }

  const gamesData = await gamesResponse.json()
  // Private game details come as 200 with an empty response. An account with no games says
  // `game_count: 0`, so the missing count is what tells the two apart. The public preview
  // recognizes the word "private".
  if (gamesData.response?.game_count === undefined) {
    throw new Error(
      "The game details of this Steam account are private. On Steam, open Edit Profile > Privacy Settings and set " +
        '"My profile" and "Game details" to Public.'
    )
  }
  const games: SteamGame[] = gamesData.response?.games || []

  // Fetch recently played games (last 2 weeks)
  const recentGamesResponse = await fetch(
    `${STEAM_API_BASE}/IPlayerService/GetRecentlyPlayedGames/v0001/?key=${apiKey}&steamid=${steamId}`,
    { signal: AbortSignal.timeout(STEAM_TIMEOUT_MS) }
  )

  let recentGames: SteamGame[] = []
  if (recentGamesResponse.ok) {
    const recentGamesData = await recentGamesResponse.json()
    recentGames = recentGamesData.response?.games || []
  } else if (config.sections?.some((section) => section === "statistics" || section === "recent_games")) {
    // These two draw the last two weeks: read as nothing played, it replaced the card with 0m
    throw new Error(`Steam API failed to fetch recently played games: HTTP ${recentGamesResponse.status}`)
  }

  // Merge recent games playtime into games list
  const gamesComRecentes = games.map((game) => {
    const recent = recentGames.find((rg) => rg.appid === game.appid)
    return {
      ...game,
      playtime_2weeks: recent?.playtime_2weeks || 0,
    }
  })

  // Depois do merge: a janela de capas depende do playtime_2weeks que acabou de
  // ser preenchido.
  const gamesWithRecent = withHeaderImages(gamesComRecentes, config)

  // Calculate statistics
  const statistics = calculateStatistics(gamesWithRecent)

  const apiData: SteamData = {
    playerSummary,
    games: gamesWithRecent,
    statistics,
  }

  // Em modo preview, manter URLs originais (não converter para base64)
  if (previewMode) {
    return apiData
  }

  // Converter URLs de imagens para base64 para que o Playwright possa carregá-las
  const dataWithBase64Images = await convertImageUrlsToBase64(apiData, previewMode)

  return dataWithBase64Images
}

/**
 * Duas variantes da mesma capa, medidas em 15/08/2026 (média de 4 jogos):
 *
 *   header.jpg           460x215   35,3 KB
 *   capsule_231x87.jpg   231x87    17,2 KB
 *
 * A lista usa a pequena. No layout em grade cada célula tem ~125px num card de
 * 415px, e no layout em lista a imagem vira fundo desfocado -- nos dois casos a
 * `header` estava superdimensionada, e cada imagem entra no SVG como base64, que
 * ainda infla ~33%. Só o card de destaque, que aparece grande, fica com a `header`.
 */
function steamImageUrl(appid: number, variante: "header" | "capsule"): string {
  const arquivo = variante === "header" ? "header.jpg" : "capsule_231x87.jpg"
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/${arquivo}`
}

/**
 * Ícone quadrado do jogo, 32x32 e ~1-3 KB.
 *
 * O `img_icon_url` que a API devolve é só um hash -- sozinho não é URL, e é por
 * isso que o componente o marcava como "often invalid". A URL completa é
 * `media.steampowered.com/steamcommunity/public/images/apps/{appid}/{hash}.jpg`
 * (ver docs/steam-images.md).
 *
 * A miniatura mostrava um recorte da capa larga, que cortava o logo no meio
 * ("COUNTER STRIK", "DOT A"). O ícone é quadrado, que é a forma do espaço.
 */
function steamIconUrl(appid: number, hash: string): string {
  return `https://media.steampowered.com/steamcommunity/public/images/apps/${appid}/${hash}.jpg`
}

/**
 * Preenche `header_image` nos jogos que vão aparecer.
 *
 * A API da Steam não devolve esse campo -- `GetOwnedGames` dá `img_icon_url` e
 * `img_logo_url`, que o próprio componente marca como "often invalid". Só o mock
 * tinha `header_image`, então o preview mostrava capa e a geração real não: os cards
 * saíam como retângulos escuros. A pista estava no comentário do componente, "we'll
 * use header_image instead **when available**" -- nunca estava.
 *
 * Preenche só a janela renderizada, não a biblioteca inteira: converter imagem para
 * base64 é uma requisição por jogo, e uma conta com 800 jogos faria 800 delas em
 * série. O recorte espelha o que RecentGames e TopGames de fato fatiam, incluindo a
 * ordenação, para não baixar imagem que ninguém vai ver.
 */
export function withHeaderImages(games: SteamGame[], config: SteamConfig): SteamGame[] {
  // SteamConfig tem index signature `unknown`, então os limites chegam sem tipo.
  // Coagir aqui evita que um valor inesperado vire um slice gigante.
  const limite = (valor: unknown, padrao: number) => (typeof valor === "number" && valor > 0 ? valor : padrao)
  const recentMax = limite(config.recent_games_max, 5)
  const topMax = limite(config.top_games_max, 5)

  const comCapa = new Set<number>()

  const porRecentes = games
    .filter((g) => (g.playtime_2weeks || 0) > 0)
    .sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0))

  // Mesma escolha que Statistics faz para o card de destaque: o mais jogado nas
  // últimas 2 semanas. É o único exibido grande, então é o único que ganha a
  // imagem maior.
  const destaque = porRecentes[0]?.appid ?? null

  porRecentes
    // Pelo menos 1: o destaque aparece mesmo com a seção Recent Games desligada
    // ou com limite menor.
    .slice(0, Math.max(recentMax, 1))
    .forEach((g) => comCapa.add(g.appid))

  games
    .filter((g) => g.playtime_forever > 0)
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .slice(0, topMax)
    .forEach((g) => comCapa.add(g.appid))

  return games.map((g) => {
    if (!comCapa.has(g.appid)) return g

    return {
      ...g,
      header_image: steamImageUrl(g.appid, g.appid === destaque ? "header" : "capsule"),
      // Só quando a API mandou o hash: sem ele não há URL a montar, e inventar
      // uma daria 404 e uma requisição perdida por jogo.
      ...(g.img_icon_url ? { icon_image: steamIconUrl(g.appid, g.img_icon_url) } : {}),
    }
  })
}

function calculateStatistics(games: SteamGame[]): SteamStatistics {
  const totalGames = games.length
  const totalPlaytime = games.reduce((acc, game) => acc + (game.playtime_forever || 0), 0)
  const recentPlaytime = games.reduce((acc, game) => acc + (game.playtime_2weeks || 0), 0)

  // Find favorite game (most played)
  const favoriteGame =
    games.filter((g) => g.playtime_forever > 0).sort((a, b) => b.playtime_forever - a.playtime_forever)[0]?.name || null

  // Top games by playtime
  const topGames = games
    .filter((g) => g.playtime_forever > 0)
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .slice(0, 10)
    .map((g) => ({
      name: g.name,
      playtime: g.playtime_forever,
    }))

  return {
    totalGames,
    totalPlaytime,
    recentPlaytime,
    favoriteGame,
    topGames,
  }
}

async function convertImageUrlsToBase64(data: any, previewMode = false): Promise<any> {
  if (Array.isArray(data)) {
    return Promise.all(data.map((item) => convertImageUrlsToBase64(item, previewMode)))
  }

  if (data && typeof data === "object") {
    const result: any = {}
    for (const [key, value] of Object.entries(data)) {
      if (
        (key === "avatar" ||
          key === "avatarmedium" ||
          key === "avatarfull" ||
          key === "header_image" ||
          key === "icon_image") &&
        typeof value === "string" &&
        (value.startsWith("http://") || value.startsWith("https://"))
      ) {
        // Em modo preview, manter URLs originais
        if (previewMode) {
          result[key] = value
        } else {
          result[key] = await embedImageOrNull(value, {
            maxBytes: STEAM_IMAGE_MAX_BYTES,
            context: `steam/${key}`,
          })
        }
      } else {
        result[key] = await convertImageUrlsToBase64(value, previewMode)
      }
    }
    return result
  }

  return data
}
