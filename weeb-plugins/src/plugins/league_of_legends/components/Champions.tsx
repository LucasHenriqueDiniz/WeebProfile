/** Champions as cards, a podium or a list: by mastery and by win rate. */

import React from "react"
import { useItemCascade } from "../../../templates/animations"
import { CARDS, GAP, PODIUM, ROW, championsHeight } from "../layout"
import type { Size } from "../options"
import type { ChampionStyle, LeagueOfLegendsData, LolChampion } from "../types"
import type { BestChampion } from "../views"
import {
  Bar,
  COLORS,
  ChampionIcon,
  GOLD,
  GOLD_TEXT,
  HUES,
  PANEL,
  Panel,
  cardArt,
  ellipsis,
  panelTinted,
  platePoints,
} from "./common"
import { nounFor } from "../../../utils/number"

/** What a champion's card, podium step or row writes. */
export interface ChampionEntry {
  champion: LolChampion
  /** The medal: mastery level, or win rate. */
  medal: string
  /** A medal that is not gold: a win rate under half. */
  plain?: boolean
  /** Under the name on a card: points, or wins and losses. */
  lines: string[]
  /** A row's big number, its small line under it, and its bar (0 to 1). */
  value: string
  detail: string
  /** The small text in the terminal, where the big number sits before it. */
  short: string
  share: number
}

export const masteryEntries = (data: LeagueOfLegendsData, rows: LeagueOfLegendsData["mastery"]): ChampionEntry[] => {
  const top = Math.max(1, data.mastery[0]?.points ?? 0)
  return rows.map((row) => ({
    champion: row.champion,
    medal: String(row.level),
    lines: [platePoints(row.points)],
    value: platePoints(row.points),
    detail: nounFor(row.points, "point"),
    short: `M${row.level}`,
    share: row.points / top,
  }))
}

export const bestEntries = (rows: BestChampion[]): ChampionEntry[] =>
  rows.map((row) => {
    const winRate = Math.round(row.winRate)
    const record = `${row.wins}W ${row.games - row.wins}L`
    return {
      champion: row.champion,
      medal: `${winRate}%`,
      plain: winRate < 50,
      lines: [record, `${row.kda.toFixed(1)} KDA`],
      value: `${winRate}%`,
      detail: `${record} · ${row.kda.toFixed(1)} KDA`,
      short: `${record} · ${row.kda.toFixed(1)} KDA`,
      share: winRate / 100,
    }
  })

const medal = (entry: ChampionEntry, size: number): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  minWidth: `${size}px`,
  height: `${size}px`,
  padding: "0 5px",
  boxSizing: "border-box",
  borderRadius: `${size}px`,
  background: entry.plain ? "#e6e0f5" : GOLD,
  color: GOLD_TEXT,
  fontSize: `${Math.round(size * 0.45)}px`,
  fontWeight: 700,
  lineHeight: `${size}px`,
})

/** The only text on a picture: white over a fixed dark veil, legible on any art. */
const VEIL = "linear-gradient(180deg, rgba(18,10,44,0) 42%, rgba(18,10,44,0.78) 68%, rgba(18,10,44,0.96) 100%)"

function Card({
  data,
  entry,
  height,
  place,
  width,
}: {
  data: LeagueOfLegendsData
  entry: ChampionEntry
  height: number
  place?: number
  width: string
}) {
  const first = place === 1
  return (
    <div
      role="img"
      aria-label={`${entry.champion.name} ${entry.medal}`}
      style={{
        position: "relative",
        overflow: "hidden",
        width,
        height: `${height}px`,
        flexShrink: 0,
        borderRadius: "18px",
        background: cardArt(data, entry.champion),
        color: "#ffffff",
        textAlign: "center",
      }}
    >
      <div style={{ position: "absolute", inset: 0, background: VEIL }} />
      {place !== undefined && (
        <span
          style={{
            position: "absolute",
            top: "8px",
            left: "8px",
            width: "28px",
            height: "28px",
            borderRadius: "10px",
            lineHeight: "28px",
            fontSize: "15px",
            fontWeight: 700,
            background: "rgba(18,10,44,0.82)",
          }}
        >
          {place}
        </span>
      )}
      <span style={{ position: "absolute", top: "7px", right: "7px", ...medal(entry, first ? 38 : 31) }}>
        {entry.medal}
      </span>
      <div style={{ position: "absolute", left: "5px", right: "5px", bottom: "9px" }}>
        <div
          style={{
            ...ellipsis,
            fontSize: first ? "18px" : "13.5px",
            lineHeight: first ? "24px" : "19px",
            fontWeight: 700,
          }}
        >
          {entry.champion.name}
        </div>
        {entry.lines.map((line, i) => (
          <div
            key={i}
            style={{
              ...ellipsis,
              fontSize: first ? "15px" : "12.5px",
              lineHeight: first ? "21px" : "17px",
              fontWeight: 600,
              color: i === 0 ? "#ffd977" : "#e6e0f5",
            }}
          >
            {line}
          </div>
        ))}
      </div>
    </div>
  )
}

interface Props {
  data: LeagueOfLegendsData
  entries: ChampionEntry[]
  kind: "mastery" | "best"
  style: ChampionStyle
  size: Size
}

function Cards({ data, entries, kind, size }: Props) {
  const cascade = useItemCascade(entries.length)
  const columns = Math.min(entries.length, CARDS.columns[size])
  const width = `calc((100% - ${(columns - 1) * GAP}px) / ${columns})`
  return (
    // Centered, so a last row with fewer cards leaves no hole on one side.
    <div
      className={cascade?.className}
      style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `${GAP}px`, ...cascade?.style }}
    >
      {entries.map((entry) => (
        <Card key={entry.champion.id} data={data} entry={entry} height={CARDS.height[kind]} width={width} />
      ))}
    </div>
  )
}

function Podium({ data, entries, kind, size }: Props) {
  const cascade = useItemCascade(entries.length)
  // Second, first, third: the winner in the middle.
  const order = [1, 0, 2].filter((i) => i < entries.length)
  return (
    <div
      className={cascade?.className}
      style={{
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        gap: `${GAP}px`,
        height: `${championsHeight(kind, "podium", size, entries.length)}px`,
        ...cascade?.style,
      }}
    >
      {order.map((i) => (
        <Card
          key={entries[i]!.champion.id}
          data={data}
          entry={entries[i]!}
          place={i + 1}
          height={PODIUM.height[size][i === 0 ? 0 : 1]!}
          width={`${PODIUM.width[size][i === 0 ? 0 : 1]}px`}
        />
      ))}
    </div>
  )
}

function List({ data, entries, kind, size }: Props) {
  const cascade = useItemCascade(entries.length)
  return (
    <div
      className={cascade?.className}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${ROW.columns[size]}, minmax(0, 1fr))`,
        gridAutoRows: `${ROW.height}px`,
        gap: `${GAP}px`,
        ...cascade?.style,
      }}
    >
      {entries.map((entry) => {
        // A win rate row takes the result's color, as a match does.
        const result = entry.plain ? HUES.red : "var(--default-color-success)"
        return (
          <Panel
            key={entry.champion.id}
            height={ROW.height}
            radius={18}
            color={kind === "best" ? panelTinted(result, 18) : PANEL}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "10px", height: "100%", padding: "0 12px 0 8px" }}
            >
              <ChampionIcon data={data} champion={entry.champion} size={42} radius={13} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{ ...ellipsis, fontSize: "14.5px", lineHeight: "20px", fontWeight: 700, color: COLORS.text }}
                >
                  {entry.champion.name}
                </div>
                <div style={{ paddingTop: "3px" }}>
                  <Bar share={entry.share} color={kind === "best" ? result : GOLD} height={10} />
                </div>
              </div>
              <div style={{ width: "112px", flexShrink: 0, textAlign: "right" }}>
                <div style={{ ...ellipsis, fontSize: "17px", lineHeight: "22px", fontWeight: 700, color: COLORS.text }}>
                  {entry.value}
                </div>
                <div
                  style={{ ...ellipsis, fontSize: "11px", lineHeight: "15px", fontWeight: 600, color: COLORS.muted }}
                >
                  {entry.detail}
                </div>
              </div>
              {/* The mastery level; on a win rate row the number is already the value. */}
              {entry.medal !== entry.value && <span style={medal(entry, 30)}>{entry.medal}</span>}
            </div>
          </Panel>
        )
      })}
    </div>
  )
}

export function Champions(props: Props): React.ReactElement {
  if (props.style === "podium") return <Podium {...props} />
  if (props.style === "list") return <List {...props} />
  return <Cards {...props} />
}
