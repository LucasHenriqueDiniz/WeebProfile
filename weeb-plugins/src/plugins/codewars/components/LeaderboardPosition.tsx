/**
 * LeaderboardPosition - Componente para exibir posição no leaderboard do Codewars
 */

import React from "react"
import { FaTrophy } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { formatNumber } from "../../shared/utils/formatting"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { CodewarsConfig } from "../types"

interface LeaderboardPositionProps {
  position?: number
  config: CodewarsConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function LeaderboardPosition({
  position,
  config,
  style = "default",
  size = "half",
}: LeaderboardPositionProps): React.ReactElement {
  if (!position) {
    return <></>
  }

  const hideTitle = config.nonEssential?.leaderboard_position_hide_title || false
  const title = config.nonEssential?.leaderboard_position_title || "Leaderboard Position"

  return (
    <section id="codewars-leaderboard-position">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <BigStats
              items={[
                {
                  value: `#${formatNumber(position)}`,
                  label: "on the global leaderboard",
                  icon: <FaTrophy className="text-yellow-500" />,
                },
              ]}
            />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "codewars",
                section: "leaderboard_position",
                size,
              })}
            />
            <TerminalLineWithDots title="Leaderboard Position" value={`#${formatNumber(position)}`} />
          </>
        }
      />
    </section>
  )
}
