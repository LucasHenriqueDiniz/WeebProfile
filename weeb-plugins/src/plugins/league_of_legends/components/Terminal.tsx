/** The terminal style: lines and bars of text, a small icon beside a champion. */

import React from "react"
import { useItemCascade } from "../../../templates/animations"
import { TERMINAL_LINE } from "../layout"
import type { TerminalLine } from "../terminal-lines"
import type { LeagueOfLegendsData, LolChampion } from "../types"
import { Bar, ChampionIcon, ItemIcon, TERMINAL, ellipsis } from "./common"

const line: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  height: `${TERMINAL_LINE}px`,
  lineHeight: `${TERMINAL_LINE}px`,
  minWidth: 0,
  whiteSpace: "nowrap",
  overflow: "hidden",
}

function Grid({ count, columns = 1, children }: { count: number; columns?: number; children: React.ReactNode }) {
  const cascade = useItemCascade(count)
  return (
    <div
      className={cascade?.className}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridAutoRows: `${TERMINAL_LINE}px`,
        columnGap: "20px",
        ...cascade?.style,
      }}
    >
      {children}
    </div>
  )
}

const label = (width: number): React.CSSProperties => ({
  ...ellipsis,
  width: `${width}px`,
  flexShrink: 0,
  fontWeight: 600,
  color: TERMINAL.label,
})

function Track({ share, color, width }: { share: number; color: string; width: number }) {
  return (
    <span style={{ display: "block", width: `${width}px`, flexShrink: 0 }}>
      <Bar share={share} color={color} height={8} track={TERMINAL.track} />
    </span>
  )
}

export function Lines({
  data,
  lines,
  columns = 1,
}: {
  data: LeagueOfLegendsData
  lines: TerminalLine[]
  columns?: number
}) {
  return (
    <Grid count={lines.length} columns={columns}>
      {lines.map((entry) => (
        <div key={entry.label} style={line}>
          <span style={label(100)}>{entry.label}:</span>
          {entry.form ? (
            <span style={{ display: "flex", gap: "5px", fontWeight: 700 }}>
              {entry.form.map((win, i) => (
                <span key={i} style={{ color: win ? TERMINAL.win : TERMINAL.loss }}>
                  {win ? "W" : "L"}
                </span>
              ))}
            </span>
          ) : entry.items ? (
            <span style={{ display: "flex", gap: "3px" }}>
              {entry.items.map((item, i) => (
                <ItemIcon key={i} data={data} item={item} size={16} />
              ))}
            </span>
          ) : (
            <>
              {entry.bar !== undefined && <Track share={entry.bar} color={TERMINAL.accent} width={140} />}
              <span
                style={{
                  ...ellipsis,
                  minWidth: 0,
                  color: entry.tone ? TERMINAL[entry.tone] : TERMINAL.text,
                }}
              >
                {entry.value}
              </span>
            </>
          )}
        </div>
      ))}
    </Grid>
  )
}

export interface TerminalChampion {
  champion: LolChampion
  share: number
  value: string
  detail: string
}

export function ChampionLines({ data, rows }: { data: LeagueOfLegendsData; rows: TerminalChampion[] }) {
  return (
    <Grid count={rows.length}>
      {rows.map((row) => (
        <div key={row.champion.id} style={line}>
          <ChampionIcon data={data} champion={row.champion} size={16} radius={4} />
          <span style={{ ...label(96), color: TERMINAL.accent }}>{row.champion.name}</span>
          <Track share={row.share} color={TERMINAL.accent} width={72} />
          <span style={{ width: "46px", flexShrink: 0, textAlign: "right", fontWeight: 700 }}>{row.value}</span>
          <span style={{ ...ellipsis, minWidth: 0, color: TERMINAL.muted }}>{row.detail}</span>
        </div>
      ))}
    </Grid>
  )
}

export function MatchLines({
  data,
  rows,
}: {
  data: LeagueOfLegendsData
  rows: Array<{ champion: LolChampion; win: boolean; score: string; detail: string }>
}) {
  return (
    <Grid count={rows.length}>
      {rows.map((row, i) => (
        <div key={i} style={line}>
          <span
            style={{ width: "34px", flexShrink: 0, fontWeight: 700, color: row.win ? TERMINAL.win : TERMINAL.loss }}
          >
            {row.win ? "WIN" : "LOSS"}
          </span>
          <ChampionIcon data={data} champion={row.champion} size={16} radius={4} />
          <span style={{ ...label(90), color: TERMINAL.accent }}>{row.champion.name}</span>
          <span style={{ width: "64px", flexShrink: 0 }}>{row.score}</span>
          <span style={{ ...ellipsis, minWidth: 0, color: TERMINAL.muted }}>{row.detail}</span>
        </div>
      ))}
    </Grid>
  )
}
