/**
 * ContestsParticipated - Componente para exibir número de contests do Codeforces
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
import type { CodeforcesConfig } from "../types"

interface ContestsParticipatedProps {
  count: number
  config: CodeforcesConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function ContestsParticipated({
  count,
  config,
  style = "default",
  size = "half",
}: ContestsParticipatedProps): React.ReactElement {
  const hideTitle = config.nonEssential?.contests_participated_hide_title || false
  const title = config.nonEssential?.contests_participated_title || "Contests Participated"

  return (
    <section id="codeforces-contests-participated">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <BigStats
              items={[
                {
                  value: formatNumber(count),
                  label: count === 1 ? "rated contest" : "rated contests",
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
                plugin: "codeforces",
                section: "contests_participated",
                size,
              })}
            />
            <TerminalLineWithDots title="Contests Participated" value={formatNumber(count)} />
          </>
        }
      />
    </section>
  )
}
