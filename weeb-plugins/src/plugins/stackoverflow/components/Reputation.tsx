/**
 * Reputation - Componente para exibir reputação do Stack Overflow
 */

import React from "react"
import { FaStar } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { CascadeGroup } from "../../../templates/animations"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { abbreviateNumber } from "../../../utils/number"
import { formatNumber } from "../../shared/utils/formatting"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { StackOverflowConfig } from "../types"

interface ReputationProps {
  reputation: number
  reputationChange: number
  config: StackOverflowConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function Reputation({
  reputation,
  reputationChange,
  config,
  style = "default",
  size = "half",
}: ReputationProps): React.ReactElement {
  const hideTitle = config.nonEssential?.reputation_hide_title || false
  const title = config.nonEssential?.reputation_title || "Stack Overflow Reputation"

  const changeText =
    reputationChange >= 0 ? `+${abbreviateNumber(reputationChange)}` : abbreviateNumber(reputationChange)
  const stats = reputationChange !== 0 ? 2 : 1

  return (
    <section id="stackoverflow-reputation">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <BigStats
              items={[
                {
                  value: formatNumber(reputation),
                  label: "reputation",
                  icon: <FaStar className="text-yellow-500" />,
                  suffix: reputationChange !== 0 && (
                    <span style={{ color: reputationChange > 0 ? "#2da44e" : "#e5484d" }}>{changeText} this month</span>
                  ),
                },
              ]}
            />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "stackoverflow",
                section: "reputation",
                size,
              })}
            />
            <CascadeGroup count={stats}>
              <TerminalLineWithDots title="Reputation" value={abbreviateNumber(reputation)} />
              {reputationChange !== 0 && <TerminalLineWithDots title="Change (month)" value={changeText} />}
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}
