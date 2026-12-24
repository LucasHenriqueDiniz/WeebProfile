import React from "react"
import { FaClock } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { SteamData, SteamNonEssentialConfig } from "../types"
import { ExternalLink } from "../../../utils/external-link"
import { steamStoreUrl } from "../services/store-url"
import { formatHours, formatPlaytime } from "../format-playtime"
import { GameRows } from "./GameRows"

interface RecentGamesProps {
  data: SteamData
  config: SteamNonEssentialConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function RecentGames({ data, config, style = "default", size = "half" }: RecentGamesProps): React.ReactElement {
  const maxGames = config.recent_games_max || 5

  // Filter games with recent playtime (last 2 weeks)
  const recentGames = (data?.games ?? [])
    .filter((game) => (game.playtime_2weeks || 0) > 0)
    .sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0))
    .slice(0, maxGames)
  const cascade = useItemCascade(recentGames.length)

  if (!data || !data.games || data.games.length === 0) {
    return <></>
  }

  const hideTitle = config.recent_games_hide_title || false
  const title = config.recent_games_title || "Recently Played Games"
  const displayStyle = config.recent_games_style || "list"

  if (recentGames.length === 0) {
    return <></>
  }

  return (
    <section id="steam-recent-games">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaClock />} />}

            {displayStyle === "compact" ? (
              <div
                className={withCascade("grid grid-cols-4 gap-3 half:grid-cols-3 half:gap-2.5", cascade)}
                style={cascade?.style}
              >
                {recentGames.map((game) => (
                  <ExternalLink
                    key={game.appid}
                    href={steamStoreUrl(game.appid)}
                    className="flex flex-col items-center gap-2 half:gap-1.5 group"
                  >
                    {game.header_image && (
                      <div className="relative w-full aspect-video overflow-hidden rounded-lg border-2 border-default-border/60 group-hover:border-default-highlight transition-all shadow-md group-hover:shadow-lg">
                        <img
                          src={game.header_image}
                          alt={game.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <div className="text-center w-full px-1">
                      <p className="text-xs half:text-[11px] font-bold text-default-text truncate w-full leading-tight mb-1">
                        {game.name}
                      </p>
                      <p className="text-[11px] half:text-[10px] text-default-highlight font-semibold">
                        {formatPlaytime(game.playtime_2weeks || 0)}
                      </p>
                    </div>
                  </ExternalLink>
                ))}
              </div>
            ) : (
              <GameRows
                games={recentGames.map((game) => ({
                  appid: game.appid,
                  name: game.name,
                  cover: game.header_image,
                  icon: game.icon_image,
                  minutes: game.playtime_2weeks || 0,
                  detail: game.playtime_forever > 0 ? `${formatHours(game.playtime_forever)} in total` : null,
                }))}
              />
            )}
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "steam",
                section: "recent_games",
                size,
              })}
            />
            <TerminalGrid
              data={recentGames.map((game) => ({
                title: game.name,
                subtitle: formatPlaytime(game.playtime_2weeks || 0),
                // 0 beside a recent playtime: the account keeps its totals private
                value: game.playtime_forever > 0 ? formatPlaytime(game.playtime_forever) : "-",
              }))}
              leftText="Total"
              centerText="Recent"
              rightText="Game"
            />
          </>
        }
      />
    </section>
  )
}
