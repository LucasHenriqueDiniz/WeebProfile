/**
 * KyuBadge - o selo de rank do Codewars: a cor do rank no contorno, com as pontas chanfradas
 */

import React from "react"

/**
 * The color Codewars gives each rank, in tones that read on a light page and on a dark one:
 * its white (8 and 7 kyu) is drawn as gray, or "7 kyu" is white on white.
 */
export function rankColor(rank: string): string {
  const level = parseInt(rank)
  if (rank.toLowerCase().includes("dan")) return level >= 3 ? "#e5484d" : "#8b949e"
  // No number is "Unranked"
  if (level >= 7 || Number.isNaN(level)) return "#8b949e"
  if (level >= 5) return "#c99700"
  if (level >= 3) return "#3c7ebb"
  return "#866cc7"
}

export const KYU_BADGE_WIDTH = 48

const ON_TOP: React.CSSProperties = { gridArea: "1 / 1" }

/** The text keeps the theme's color: at 11px the gold of 5 and 6 kyu is 2.6:1 on a light page. */
export function KyuBadge({ rank }: { rank: string }): React.ReactElement {
  const color = rankColor(rank)
  return (
    <span
      className="inline-grid font-semibold text-center whitespace-nowrap text-default-text"
      style={{ width: KYU_BADGE_WIDTH, height: 18, fontSize: 11, lineHeight: "18px" }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={KYU_BADGE_WIDTH}
        height={18}
        viewBox={`0 0 ${KYU_BADGE_WIDTH} 18`}
        style={ON_TOP}
        aria-hidden="true"
      >
        <path d="M6 .75h36l5 8.25-5 8.25H6L1 9Z" fill={color} fillOpacity={0.12} stroke={color} strokeWidth={1.25} />
      </svg>
      <span style={ON_TOP}>{rank}</span>
    </span>
  )
}
