/**
 * Badges - Componente para exibir badges do Stack Overflow
 */

import React from "react"
import { FaCircle } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { CascadeGroup } from "../../../templates/animations"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { StackOverflowConfig } from "../types"

/** Stack Overflow marks each class with a dot of its metal. */
const medal = (color: string) => <FaCircle size={10} style={{ color }} />

interface BadgesProps {
  badges: { gold: number; silver: number; bronze: number }
  config: StackOverflowConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function Badges({ badges, config, style = "default", size = "half" }: BadgesProps): React.ReactElement {
  const hideTitle = config.nonEssential?.badges_hide_title || false
  const title = config.nonEssential?.badges_title || "Stack Overflow Badges"

  const totalBadges = badges.gold + badges.silver + badges.bronze

  return (
    <section id="stackoverflow-badges">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <BigStats
              items={[
                { value: abbreviateNumber(totalBadges), label: "Badges" },
                { value: abbreviateNumber(badges.gold), label: "Gold", icon: medal("#d9a400") },
                { value: abbreviateNumber(badges.silver), label: "Silver", icon: medal("#9aa4ae") },
                { value: abbreviateNumber(badges.bronze), label: "Bronze", icon: medal("#c67f45") },
              ].map((item, index) => (index > 0 ? { ...item, color: "var(--default-color-default)" } : item))}
            />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "stackoverflow",
                section: "badges",
                size,
              })}
            />
            <CascadeGroup count={4}>
              <TerminalLineWithDots title="Total Badges" value={abbreviateNumber(totalBadges)} />
              <TerminalLineWithDots title="Gold" value={abbreviateNumber(badges.gold)} />
              <TerminalLineWithDots title="Silver" value={abbreviateNumber(badges.silver)} />
              <TerminalLineWithDots title="Bronze" value={abbreviateNumber(badges.bronze)} />
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}
