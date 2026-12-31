/** Averages as tiles, and the lanes played as bars. */

import React from "react"
import { useItemCascade } from "../../../templates/animations"
import { GAP, ROLES_PANEL, STAT_TILE, rolesHeight, statColumns } from "../layout"
import type { Size } from "../options"
import { ROLE_LABEL } from "../terminal-lines"
import { nounFor } from "../../../utils/number"
import type { RoleRow, StatTile } from "../views"
import { Bar, COLORS, HUES, LOSS_FILL, Panel, Pill, WIN_FILL, ellipsis, onSurface, panelTinted } from "./common"
import type { Role } from "../types"

/** Each number's color; a win rate under half is red. */
const STAT_HUES: Record<string, string> = {
  winrate: HUES.green,
  kda: HUES.blue,
  cs: HUES.gold,
  kp: HUES.purple,
  vision: HUES.teal,
  damage: HUES.orange,
  penta: HUES.pink,
}

const ROLE_HUES: Record<Role, string> = {
  TOP: HUES.orange,
  JUNGLE: HUES.green,
  MIDDLE: HUES.blue,
  BOTTOM: HUES.gold,
  UTILITY: HUES.purple,
}

const statHue = (tile: StatTile): string =>
  tile.key === "winrate" && parseInt(tile.value, 10) < 50 ? HUES.red : STAT_HUES[tile.key]!

export function Averages({ tiles, size }: { tiles: StatTile[]; size: Size }) {
  const cascade = useItemCascade(tiles.length)
  const columns = statColumns(size, tiles.length)
  const basis = `calc((100% - ${(columns - 1) * GAP}px) / ${columns})`
  return (
    <div
      className={cascade?.className}
      style={{ display: "flex", flexWrap: "wrap", gap: `${GAP}px`, ...cascade?.style }}
    >
      {tiles.map((tile) => {
        const hue = statHue(tile)
        return (
          // Growing from the same basis: a short last row fills the width.
          <div key={tile.key} style={{ flex: `1 0 ${basis}`, minWidth: 0 }}>
            <Panel
              height={STAT_TILE}
              radius={18}
              color={panelTinted(hue)}
              style={{ padding: "10px 4px", textAlign: "center" }}
            >
              <div
                style={{
                  ...ellipsis,
                  fontSize: "26px",
                  lineHeight: "32px",
                  fontWeight: 700,
                  color: onSurface(hue, 55),
                }}
              >
                {tile.value}
              </div>
              <div
                style={{ ...ellipsis, fontSize: "11.5px", lineHeight: "18px", fontWeight: 600, color: COLORS.muted }}
              >
                {tile.label}
              </div>
            </Panel>
          </div>
        )
      })}
    </div>
  )
}

export function Roles({ rows }: { rows: RoleRow[] }) {
  const cascade = useItemCascade(rows.length)
  return (
    <Panel height={rolesHeight(rows.length)} radius={24} style={{ padding: `${ROLES_PANEL.padding}px 14px` }}>
      <div
        className={cascade?.className}
        style={{ display: "flex", flexDirection: "column", gap: `${GAP}px`, ...cascade?.style }}
      >
        {rows.map((row) => (
          <div
            key={row.role}
            style={{ display: "flex", alignItems: "center", gap: "10px", height: `${ROLES_PANEL.row}px` }}
          >
            <span style={{ width: "64px", flexShrink: 0, fontSize: "14px", fontWeight: 700, color: COLORS.text }}>
              {ROLE_LABEL[row.role]}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Bar share={row.share} color={ROLE_HUES[row.role]} height={18} />
            </div>
            <span
              style={{
                width: "66px",
                flexShrink: 0,
                textAlign: "right",
                fontSize: "12.5px",
                fontWeight: 600,
                color: COLORS.muted,
                whiteSpace: "nowrap",
              }}
            >
              {row.games} {nounFor(row.games, "game")}
            </span>
            <span style={{ width: "54px", flexShrink: 0, display: "flex", justifyContent: "flex-end" }}>
              <Pill background={row.winRate >= 50 ? WIN_FILL : LOSS_FILL} color="#ffffff">
                {row.winRate}%
              </Pill>
            </span>
          </div>
        ))}
      </div>
    </Panel>
  )
}
