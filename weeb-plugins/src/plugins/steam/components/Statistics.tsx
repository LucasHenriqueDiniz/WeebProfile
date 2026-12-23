import React from "react"
import { FaSteam } from "react-icons/fa"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { SteamData, SteamNonEssentialConfig } from "../types"
import { ExternalLink } from "../../../utils/external-link"
import { steamStoreUrl } from "../services/store-url"
import { formatHours, formatPlaytime, hidesTotalPlaytime } from "../format-playtime"

interface StatisticsProps {
  data: SteamData
  config: SteamNonEssentialConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export const PROFILE_HEIGHT = 40
export const FEATURED_HEIGHT = { half: 96, full: 120 } as const
/** Steam's own dark blue: the cover fades into it. */
const FEATURED_BACKGROUND = "#101822"

type Game = SteamData["games"][number]

/**
 * The most played game of the last two weeks, with its cover in sight: at its own proportions on
 * the right, fading into the text. It was blurred under a black layer, with a cut of the same
 * picture beside the name.
 */
function FeaturedGame({ game, showTotal, size }: { game: Game; showTotal: boolean; size: "half" | "full" }) {
  const height = FEATURED_HEIGHT[size]
  const coverWidth = Math.round((height * 460) / 215)
  return (
    <ExternalLink
      href={steamStoreUrl(game.appid)}
      className="block relative overflow-hidden rounded-xl w-full"
      style={{ height, background: FEATURED_BACKGROUND }}
    >
      {game.header_image && (
        <>
          <img
            src={game.header_image}
            alt={game.name}
            style={{ position: "absolute", top: 0, right: 0, width: coverWidth, height, objectFit: "cover" }}
          />
          <span
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: coverWidth + 1,
              height,
              background: `linear-gradient(to right, ${FEATURED_BACKGROUND}, transparent 55%)`,
            }}
          />
        </>
      )}
      <span
        className="relative flex flex-col justify-center h-full"
        style={{
          padding: "0 16px",
          width: game.header_image ? `calc(100% - ${Math.round(coverWidth * 0.8)}px)` : "100%",
        }}
      >
        <span style={{ fontSize: 12, lineHeight: "18px", color: "#9fb2c4" }}>Playing lately</span>
        <span className="truncate font-semibold" style={{ fontSize: 18, lineHeight: "26px", color: "#ffffff" }}>
          {game.name}
        </span>
        <span className="truncate" style={{ fontSize: 13, lineHeight: "20px", color: "#c7d5e0" }}>
          {formatHours(game.playtime_2weeks || 0)}
          {showTotal && ` of ${formatHours(game.playtime_forever)}`}
        </span>
      </span>
    </ExternalLink>
  )
}

export function Statistics({ data, config, style = "default", size = "half" }: StatisticsProps): React.ReactElement {
  if (!data || !data.statistics) {
    return <></>
  }

  const hideTitle = config.statistics_hide_title || false
  const title = config.statistics_title || "Gaming Statistics"
  const showFeatured = config.statistics_show_featured !== false // Default: true
  const stats = data.statistics
  const showTotal = !hidesTotalPlaytime(stats)
  const activeGames = data.games.filter((g) => (g.playtime_2weeks || 0) > 0)

  // Get featured game (most played in last 2 weeks)
  const featuredGame =
    activeGames.length > 0 ? activeGames.sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0))[0] : null

  return (
    <section id="steam-statistics">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaSteam />} />}

            {data.playerSummary && (
              <ExternalLink
                href={data.playerSummary.profileurl}
                className="w-full overflow-hidden flex items-center gap-3"
                style={{ height: PROFILE_HEIGHT }}
              >
                {data.playerSummary.avatarfull && (
                  <img
                    src={data.playerSummary.avatarfull}
                    alt={`${data.playerSummary.personaname}'s avatar`}
                    className="rounded-md flex-shrink-0"
                    style={{ width: PROFILE_HEIGHT, height: PROFILE_HEIGHT }}
                  />
                )}
                <span className="flex-1 truncate text-lg font-semibold text-default-text">
                  {data.playerSummary.personaname}
                </span>
              </ExternalLink>
            )}

            <BigStats
              items={[
                { value: stats.totalGames.toLocaleString("en-US"), label: stats.totalGames === 1 ? "game" : "games" },
                ...(showTotal ? [{ value: formatHours(stats.totalPlaytime), label: "played" }] : []),
                { value: formatHours(stats.recentPlaytime), label: "last 2 weeks" },
              ]}
            />

            {showFeatured && featuredGame && <FeaturedGame game={featuredGame} showTotal={showTotal} size={size} />}
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "steam",
                section: "statistics",
                size,
              })}
            />
            {data.playerSummary && <TerminalLineWithDots title="Profile" value={data.playerSummary.personaname} />}
            <TerminalLineWithDots title="Total Games" value={String(stats.totalGames)} />
            {showTotal && <TerminalLineWithDots title="Total Playtime" value={formatPlaytime(stats.totalPlaytime)} />}
            <TerminalLineWithDots title="Recent Playtime" value={formatPlaytime(stats.recentPlaytime)} />
            {stats.favoriteGame && <TerminalLineWithDots title="Favorite Game" value={stats.favoriteGame} />}
          </>
        }
      />
    </section>
  )
}
