/**
 * GameRows - os jogos como na biblioteca da Steam: a capa larga, o nome, e as horas à direita
 *
 * The cover used to be a blurred background at 10% behind the name, so the one thing people
 * recognize a game by could not be seen. The bar compares each game with the first.
 */

import React from "react"
import { FaGamepad } from "react-icons/fa"
import { useAnimations, useItemCascade, withCascade } from "../../../templates/animations"
import { ExternalLink } from "../../../utils/external-link"
import { formatHours } from "../format-playtime"
import { steamStoreUrl } from "../services/store-url"

export const GAME_ROW_HEIGHT = 56
export const GAME_ROW_GAP = 10
/** Steam's small capsule, 231x87, whole. The most played one is the store's header, cut by a strip. */
const COVER = { width: 120, height: 46 } as const

export interface GameRow {
  appid: number
  name: string
  cover?: string | null
  icon?: string | null
  minutes: number
  /** The line under the name. */
  detail?: string | null
}

export function gameRowsHeight(count: number): number {
  return count === 0 ? 0 : count * GAME_ROW_HEIGHT + (count - 1) * GAME_ROW_GAP
}

export function GameRows({ games }: { games: GameRow[] }): React.ReactElement {
  const animations = useAnimations()
  const cascade = useItemCascade(games.length)
  const top = Math.max(1, ...games.map((game) => game.minutes))
  return (
    <div className={withCascade("flex flex-col w-full", cascade)} style={{ gap: GAME_ROW_GAP, ...cascade?.style }}>
      {games.map((game) => (
        <ExternalLink
          key={game.appid}
          href={steamStoreUrl(game.appid)}
          className="flex items-center gap-3 w-full overflow-hidden"
          style={{ height: GAME_ROW_HEIGHT }}
        >
          <span
            className="flex items-center justify-center flex-shrink-0 overflow-hidden rounded-md text-default-muted"
            style={{
              ...COVER,
              background: "color-mix(in srgb, var(--default-color-muted) 18%, transparent)",
            }}
          >
            {game.cover ? (
              <img src={game.cover} alt={game.name} className="w-full h-full object-cover" />
            ) : game.icon ? (
              <img src={game.icon} alt={game.name} className="rounded" style={{ width: 36, height: 36 }} />
            ) : (
              <FaGamepad size={24} />
            )}
          </span>
          <span className="flex flex-col flex-1 min-w-0">
            <span className="flex items-baseline gap-3">
              <span
                className="flex-1 truncate font-semibold text-default-text"
                style={{ fontSize: 15, lineHeight: "22px" }}
              >
                {game.name}
              </span>
              <span
                className="flex-shrink-0 whitespace-nowrap font-semibold text-default-highlight tabular-nums"
                style={{ fontSize: 17, lineHeight: "22px" }}
              >
                {formatHours(game.minutes)}
              </span>
            </span>
            {game.detail && (
              <span className="truncate text-default-muted" style={{ fontSize: 12, lineHeight: "16px" }}>
                {game.detail}
              </span>
            )}
            <span
              className="block w-full overflow-hidden rounded-full bg-default-15"
              style={{ height: 4, marginTop: 6 }}
            >
              <span
                className={`block h-full rounded-full${animations ? " weeb-bar" : ""}`}
                style={{
                  width: `${Math.max(1, (game.minutes / top) * 100)}%`,
                  background: "var(--default-color-highlight)",
                }}
              />
            </span>
          </span>
        </ExternalLink>
      ))}
    </div>
  )
}
