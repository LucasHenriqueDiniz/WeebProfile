/**
 * RatingRank - Componente para exibir rating e rank do Codeforces
 */

import React from "react"
import { IoStatsChartOutline } from "react-icons/io5"
import { CascadeGroup } from "../../../templates/animations"
import { BigStats, BIG_STATS_HEIGHT } from "../../../templates/Default/BigStats"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { formatNumber } from "../../shared/utils/formatting"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { CodeforcesConfig } from "../types"

/**
 * Codeforces' titles, lowest first, in its colors moved to tones that read on a light page and
 * on a dark one (its own expert is pure blue, unreadable on GitHub's dark). The last words
 * match: "international master" and "legendary grandmaster" are steps of their own.
 */
const TIERS = [
  { name: "newbie", color: "#8b949e" },
  { name: "pupil", color: "#3f9c35" },
  { name: "specialist", color: "#12a594" },
  { name: "expert", color: "#4c7dfa" },
  { name: "candidate master", color: "#b65fd0" },
  { name: "international master", color: "#e08a1e" },
  { name: "international grandmaster", color: "#e5484d" },
  { name: "legendary grandmaster", color: "#e5484d" },
] as const

/** The rating each step after the first starts at. */
const TIER_RATINGS = [1200, 1400, 1600, 1900, 2100, 2400, 3000]

/**
 * "master" and "grandmaster" share the step of the longer title next to them. A title of its own
 * (past 4000 it is the person's handle) goes by the rating. -1 for who was never rated.
 */
export function tierOf(rank: string, rating: number): number {
  const name = rank.toLowerCase()
  const exact = TIERS.findIndex((step) => step.name === name)
  if (exact >= 0) return exact
  if (name.endsWith("grandmaster")) return 6
  if (name.endsWith("master")) return 5
  return rating > 0 ? TIER_RATINGS.filter((start) => rating >= start).length : -1
}

interface RatingRankProps {
  rating: number
  rank: string
  config: CodeforcesConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function RatingRank({
  rating,
  rank,
  config,
  style = "default",
  size = "half",
}: RatingRankProps): React.ReactElement {
  const hideTitle = config.nonEssential?.rating_rank_hide_title || false
  const title = config.nonEssential?.rating_rank_title || "Codeforces Rating & Rank"
  const tierIndex = tierOf(rank, rating)
  const color = TIERS[tierIndex]?.color ?? "var(--default-color-muted)"

  return (
    <section id="codeforces-rating-rank">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<IoStatsChartOutline />} />}
            <div className="flex items-start gap-6 w-full" style={{ height: BIG_STATS_HEIGHT }}>
              <div className="flex-shrink-0">
                <BigStats items={[{ value: formatNumber(rating), label: "Rating", color }]} />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <p className="text-base font-semibold truncate capitalize" style={{ color, lineHeight: "32px" }}>
                  {rank}
                </p>
                {/* The ladder: a step per title, filled up to this one. */}
                <div className="flex w-full" style={{ gap: 3, height: 8, marginTop: 5 }}>
                  {TIERS.map((step, i) => (
                    <span
                      key={step.name}
                      className="flex-1"
                      style={{
                        borderRadius: 2,
                        backgroundColor: i <= tierIndex ? step.color : "var(--default-color-muted)",
                        opacity: i <= tierIndex ? 1 : 0.25,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "codeforces",
                section: "rating_rank",
                size,
              })}
            />
            <CascadeGroup count={2}>
              <TerminalLineWithDots title="Rank" value={rank} />
              <TerminalLineWithDots title="Rating" value={formatNumber(rating)} />
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}
