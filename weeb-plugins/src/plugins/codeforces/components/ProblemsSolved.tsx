/**
 * ProblemsSolved - Componente para exibir problemas resolvidos do Codeforces
 */

import React from "react"
import { FaCheckCircle } from "react-icons/fa"
import { IoStatsChartOutline } from "react-icons/io5"
import { CascadeGroup, useItemCascade, withCascade } from "../../../templates/animations"
import { BigStats } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { formatNumber } from "../../shared/utils/formatting"
import type { CodeforcesConfig } from "../types"

/** The tallest column (40px) with its number over it and its letter under it. */
export const PROBLEMS_SOLVED_HEIGHT = 14 + 40 + 18

interface ProblemsSolvedProps {
  total: number
  byDifficulty: Record<string, number>
  /** The total is a lower bound: it is shown with a trailing "+". */
  capped?: boolean
  config: CodeforcesConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function ProblemsSolved({
  total,
  byDifficulty,
  capped = false,
  config,
  style = "default",
  size = "half",
}: ProblemsSolvedProps): React.ReactElement {
  const hideTitle = config.nonEssential?.problems_solved_hide_title || false
  const title = config.nonEssential?.problems_solved_title || "Programming Problems Solved"
  // Exact, like each difficulty below: the total reads the same as the Codeforces
  // profile, and the difficulties visibly add up to it.
  const totalLabel = `${formatNumber(total)}${capped ? "+" : ""}`

  const difficultyOrder = ["A", "B", "C", "D", "E", "F", "G", "H", "I+", "Other"]
  const sortedDifficulties = Object.entries(byDifficulty)
    .filter(([_, count]) => count > 0)
    .sort(([a], [b]) => {
      const aIndex = difficultyOrder.indexOf(a)
      const bIndex = difficultyOrder.indexOf(b)
      if (aIndex === -1 && bIndex === -1) return 0
      if (aIndex === -1) return 1
      if (bIndex === -1) return -1
      return aIndex - bIndex
    })
  const cascade = useItemCascade(sortedDifficulties.length)
  const top = Math.max(1, ...sortedDifficulties.map(([, count]) => count))

  return (
    <section id="codeforces-problems-solved">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <div className="flex items-end gap-6 half:gap-4 w-full" style={{ height: PROBLEMS_SOLVED_HEIGHT }}>
              <div className="flex-shrink-0 self-start">
                <BigStats
                  items={[{ value: totalLabel, label: "solved", icon: <FaCheckCircle className="text-green-500" /> }]}
                />
              </div>
              {sortedDifficulties.length > 0 && (
                // A column per problem letter: how deep into a contest this person gets.
                <div className={withCascade("flex items-end flex-1 gap-1 min-w-0", cascade)} style={cascade?.style}>
                  {sortedDifficulties.map(([difficulty, count]) => (
                    <div key={difficulty} className="flex flex-col items-center flex-1 min-w-0">
                      <span
                        className="text-default-muted tabular-nums"
                        // Ten columns of four digits touch at 11px in a half card.
                        style={{ fontSize: count >= 1000 ? 10 : 11, lineHeight: "14px" }}
                      >
                        {formatNumber(count)}
                      </span>
                      <span
                        className="block w-full bg-default-highlight"
                        style={{ height: Math.max(3, Math.round((count / top) * 40)), borderRadius: "3px 3px 0 0" }}
                      />
                      <span
                        className="text-default-text font-medium whitespace-nowrap"
                        style={{ fontSize: 12, lineHeight: "18px" }}
                      >
                        {difficulty === "Other" ? "…" : difficulty}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "codeforces",
                section: "problems_solved",
                size,
              })}
            />
            <CascadeGroup count={sortedDifficulties.length + 1}>
              <TerminalLineWithDots title="Total Problems Solved" value={totalLabel} />
              {sortedDifficulties.map(([difficulty, count]) => (
                <TerminalLineWithDots key={difficulty} title={`Difficulty ${difficulty}`} value={formatNumber(count)} />
              ))}
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}
