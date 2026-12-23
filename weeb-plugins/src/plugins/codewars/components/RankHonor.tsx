/**
 * RankHonor - Componente para exibir rank e honor do Codewars
 */

import React from "react"
import { FaTrophy } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { CascadeGroup } from "../../../templates/animations"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { formatNumber } from "../../shared/utils/formatting"
import { rankColor } from "./KyuBadge"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { CodewarsConfig } from "../types"

interface RankHonorProps {
  rank: { name: string; color: string }
  honor: number
  config: CodewarsConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function RankHonor({
  rank,
  honor,
  config,
  style = "default",
  size = "half",
}: RankHonorProps): React.ReactElement {
  const hideTitle = config.nonEssential?.rank_honor_hide_title || false
  const title = config.nonEssential?.rank_honor_title || "Codewars Rank & Honor"

  return (
    <section id="codewars-rank-honor">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <BigStats
              items={[
                { value: rank.name, label: "Rank", color: rankColor(rank.name) },
                { value: formatNumber(honor), label: "Honor", icon: <FaTrophy className="text-yellow-500" /> },
              ]}
            />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "codewars",
                section: "rank_honor",
                size,
              })}
            />
            <CascadeGroup count={2}>
              <TerminalLineWithDots title="Rank" value={rank.name} />
              <TerminalLineWithDots title="Honor" value={formatNumber(honor)} />
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}
