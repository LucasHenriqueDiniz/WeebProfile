/** The last match as a banner or a compact line, and the recent ones as rows or icons. */

import React from "react"
import { useItemCascade } from "../../../templates/animations"
import { artKey } from "../art-keys"
import { GAP, ROW, TILES, historyTile, lastMatchHeight } from "../layout"
import type { Size } from "../options"
import { minutes } from "../terminal-lines"
import type { HistoryStyle, LastMatchStyle, LeagueOfLegendsData, LolMatch } from "../types"
import { kdaRatio } from "../views"
import {
  COLORS,
  ChampionIcon,
  ItemIcon,
  LOSS,
  LOSS_FILL,
  Panel,
  Pill,
  WIN_FILL,
  ago,
  ellipsis,
  panelTinted,
  picture,
  useMotion,
} from "./common"

const resultName = (match: LolMatch): string => (match.win ? "Victory" : "Defeat")
/** The whole block takes the result's color. */
const resultColor = (match: LolMatch, share = 18): string =>
  panelTinted(match.win ? "var(--default-color-success)" : LOSS, share)
const resultFill = (match: LolMatch): string => (match.win ? WIN_FILL : LOSS_FILL)
const score = (match: LolMatch): string => `${match.kills} / ${match.deaths} / ${match.assists}`
const kdaText = (match: LolMatch): string => `${kdaRatio(match.kills, match.deaths, match.assists).toFixed(1)} KDA`

function Items({
  data,
  match,
  size,
  gap = 6,
}: {
  data: LeagueOfLegendsData
  match: LolMatch
  size: number
  gap?: number
}) {
  const cascade = useItemCascade(match.items.length)
  return (
    <div
      className={cascade?.className}
      style={{ display: "flex", gap: `${gap}px`, height: `${size}px`, ...cascade?.style }}
    >
      {match.items.map((item, i) => (
        <ItemIcon key={i} data={data} item={item} size={size} />
      ))}
    </div>
  )
}

function Splash({ data, match, style }: { data: LeagueOfLegendsData; match: LolMatch; style: React.CSSProperties }) {
  const zoom = useMotion("lol-zoom")
  if (!data.images[artKey("centered", match.champion.id)]) return null
  return (
    <div
      className={zoom}
      role="img"
      aria-label={match.champion.name}
      style={{
        position: "absolute",
        background: `${picture("centered", match.champion.id)} center 20% / cover`,
        ...style,
      }}
    />
  )
}

const soft = (color: string, share: number): string => `color-mix(in srgb, ${color} ${share}%, transparent)`

function Big({ children, font, line, halo }: { children: React.ReactNode; font: number; line: number; halo: string }) {
  return (
    <span
      style={{
        fontSize: `${font}px`,
        lineHeight: `${line}px`,
        fontWeight: 700,
        whiteSpace: "nowrap",
        color: COLORS.text,
        textShadow: `0 0 8px ${halo}, 0 0 12px ${halo}`,
      }}
    >
      {children}
    </span>
  )
}

function Banner({ data, match, size }: { data: LeagueOfLegendsData; match: LolMatch; size: Size }) {
  const full = size === "full"
  const color = resultColor(match, 20)
  const loaded = Boolean(data.images[artKey("centered", match.champion.id)])
  const background = loaded ? color : `linear-gradient(120deg, ${color} 45%, ${resultColor(match, 45)})`
  const small: React.CSSProperties = {
    ...ellipsis,
    fontSize: "15px",
    lineHeight: "22px",
    fontWeight: 600,
    color: COLORS.text,
    textShadow: `0 0 6px ${color}, 0 0 8px ${color}`,
  }
  const pills = (
    <div style={{ display: "flex", gap: "6px", height: "28px", alignItems: "center" }}>
      <Pill background={resultFill(match)} color="#ffffff" size={15}>
        {resultName(match)}
      </Pill>
      <Pill size={13}>{minutes(match.duration)}</Pill>
      <Pill size={13}>{match.queue}</Pill>
      <Pill size={13}>{ago(match.endedAt)}</Pill>
    </div>
  )
  if (full) {
    return (
      <Panel height={lastMatchHeight("banner", size)} radius={26} color={background}>
        <Splash data={data} match={match} style={{ top: 0, bottom: 0, left: "320px", right: 0 }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(90deg, ${color} 40%, ${soft(color, 70)} 52%, transparent 80%)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "20px",
            top: 0,
            bottom: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          {pills}
          <Big font={50} line={56} halo={color}>
            {score(match)}
          </Big>
          <div style={{ ...small, fontSize: "18px", maxWidth: "460px" }}>
            {match.champion.name} · {kdaText(match)} · {match.cs} CS
          </div>
          <Items data={data} match={match} size={48} />
        </div>
      </Panel>
    )
  }
  return (
    <Panel height={lastMatchHeight("banner", size)} radius={26} color={background}>
      <Splash
        data={data}
        match={match}
        style={{ top: 0, height: "178px", left: 0, right: 0, backgroundPosition: "center 0" }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          // Past the art's edge, which would show as a line where the card is scaled.
          height: "180px",
          background: `linear-gradient(180deg, transparent 44%, ${soft(color, 72)} 76%, ${color} 97%, ${color})`,
        }}
      />
      <div style={{ position: "absolute", left: "12px", top: "12px" }}>{pills}</div>
      <div
        style={{
          position: "absolute",
          left: "16px",
          right: "16px",
          top: "126px",
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "10px",
        }}
      >
        <Big font={38} line={48} halo={color}>
          {score(match)}
        </Big>
        <span style={{ ...small, fontSize: "21px", minWidth: 0 }}>{match.champion.name}</span>
      </div>
      <div style={{ ...small, position: "absolute", left: "16px", right: "16px", top: "178px" }}>
        {kdaText(match)} · {match.cs} CS
      </div>
      <div style={{ position: "absolute", left: "16px", top: "208px" }}>
        <Items data={data} match={match} size={45} gap={6} />
      </div>
    </Panel>
  )
}

function Compact({ data, match, size }: { data: LeagueOfLegendsData; match: LolMatch; size: Size }) {
  const full = size === "full"
  const meta = `${match.champion.name} · ${minutes(match.duration)} · ${match.queue}`
  const who = (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", height: "26px" }}>
        <Pill background={resultFill(match)} color="#ffffff" size={13}>
          {resultName(match)}
        </Pill>
        <span style={{ fontSize: "12.5px", fontWeight: 600, color: COLORS.muted, whiteSpace: "nowrap" }}>
          {ago(match.endedAt)}
        </span>
      </div>
      <div style={{ ...ellipsis, fontSize: "13.5px", lineHeight: "22px", fontWeight: 600, color: COLORS.text }}>
        {meta}
      </div>
    </div>
  )
  const numbers = (
    <div style={{ textAlign: "right", flexShrink: 0 }}>
      <div style={{ fontSize: "22px", lineHeight: "28px", fontWeight: 700, color: COLORS.text, whiteSpace: "nowrap" }}>
        {score(match)}
      </div>
      <div
        style={{ fontSize: "12.5px", lineHeight: "18px", fontWeight: 600, color: COLORS.muted, whiteSpace: "nowrap" }}
      >
        {kdaText(match)} · {match.cs} CS
      </div>
    </div>
  )
  return (
    <Panel height={lastMatchHeight("compact", size)} radius={22} color={resultColor(match)}>
      {full ? (
        <div style={{ display: "flex", alignItems: "center", gap: "14px", height: "100%", padding: "0 16px 0 12px" }}>
          <ChampionIcon data={data} champion={match.champion} size={60} radius={16} />
          {who}
          <Items data={data} match={match} size={40} />
          <div style={{ width: "150px" }}>{numbers}</div>
        </div>
      ) : (
        <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", height: "52px" }}>
            <ChampionIcon data={data} champion={match.champion} size={52} radius={15} />
            {who}
            {numbers}
          </div>
          <Items data={data} match={match} size={38} />
        </div>
      )}
    </Panel>
  )
}

export function LastMatch({
  data,
  match,
  style,
  size,
}: {
  data: LeagueOfLegendsData
  match: LolMatch
  style: LastMatchStyle
  size: Size
}) {
  return style === "compact" ? (
    <Compact data={data} match={match} size={size} />
  ) : (
    <Banner data={data} match={match} size={size} />
  )
}

const cell: React.CSSProperties = { ...ellipsis, flexShrink: 0, fontSize: "12.5px", fontWeight: 600 }

function HistoryRow({ data, match, size }: { data: LeagueOfLegendsData; match: LolMatch; size: Size }) {
  const result = match.win ? "Win" : "Loss"
  const resultStyle: React.CSSProperties = { color: match.win ? COLORS.win : COLORS.loss, fontWeight: 700 }
  return (
    <Panel height={ROW.height} radius={18} color={resultColor(match)}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", height: "100%", padding: "0 14px 0 8px" }}>
        <ChampionIcon data={data} champion={match.champion} size={42} radius={13} />
        {size === "full" ? (
          <>
            <span style={{ ...ellipsis, flex: 1, minWidth: 0, fontSize: "15px", fontWeight: 700, color: COLORS.text }}>
              {match.champion.name}
            </span>
            <span style={{ ...cell, ...resultStyle, width: "40px", fontSize: "14px" }}>{result}</span>
            <span style={{ ...cell, width: "106px", fontSize: "17px", fontWeight: 700, color: COLORS.text }}>
              {score(match)}
            </span>
            <span style={{ ...cell, width: "76px", color: COLORS.muted }}>{kdaText(match)}</span>
            <span style={{ ...cell, width: "60px", color: COLORS.muted }}>{match.cs} CS</span>
            <span style={{ ...cell, width: "46px", color: COLORS.muted }}>{minutes(match.duration)}</span>
            <span style={{ ...cell, width: "96px", color: COLORS.muted }}>{match.queue}</span>
            <span style={{ ...cell, width: "62px", textAlign: "right", color: COLORS.muted }}>
              {ago(match.endedAt)}
            </span>
          </>
        ) : (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...ellipsis, fontSize: "14.5px", lineHeight: "20px", fontWeight: 700, color: COLORS.text }}>
                {match.champion.name}
              </div>
              <div
                style={{ ...ellipsis, fontSize: "11.5px", lineHeight: "17px", fontWeight: 600, color: COLORS.muted }}
              >
                <span style={resultStyle}>{result}</span> · {match.queue} · {ago(match.endedAt)}
              </div>
            </div>
            <div style={{ flexShrink: 0, textAlign: "right" }}>
              <div
                style={{
                  fontSize: "16px",
                  lineHeight: "21px",
                  fontWeight: 700,
                  color: COLORS.text,
                  whiteSpace: "nowrap",
                }}
              >
                {score(match)}
              </div>
              <div
                style={{
                  fontSize: "11.5px",
                  lineHeight: "17px",
                  fontWeight: 600,
                  color: COLORS.muted,
                  whiteSpace: "nowrap",
                }}
              >
                {match.cs} CS · {minutes(match.duration)}
              </div>
            </div>
          </>
        )}
      </div>
    </Panel>
  )
}

function HistoryTile({
  data,
  match,
  tile,
}: {
  data: LeagueOfLegendsData
  match: LolMatch
  tile: ReturnType<typeof historyTile>
}) {
  const { icon, chip } = tile
  const badge = Math.max(20, Math.round(icon * 0.27))
  return (
    <div
      aria-label={`${match.champion.name}, ${resultName(match)}, ${score(match)}`}
      style={{ width: `${icon}px`, height: `${tile.height}px`, textAlign: "center" }}
    >
      <div style={{ position: "relative", width: `${icon}px`, height: `${icon}px` }}>
        <ChampionIcon
          data={data}
          champion={match.champion}
          size={icon}
          radius={Math.round(icon * 0.3)}
          style={{ boxSizing: "border-box", border: `4px solid ${resultFill(match)}`, backgroundOrigin: "border-box" }}
        />
        {/* The result in a letter too, for who does not tell the two colors apart. */}
        <span
          style={{
            position: "absolute",
            right: "-2px",
            bottom: "-2px",
            width: `${badge}px`,
            height: `${badge}px`,
            borderRadius: `${Math.round(badge * 0.4)}px`,
            background: resultFill(match),
            color: "#ffffff",
            fontSize: `${Math.round(badge * 0.55)}px`,
            lineHeight: `${badge}px`,
            fontWeight: 700,
          }}
        >
          {match.win ? "W" : "L"}
        </span>
      </div>
      <div
        className="default-on-surface"
        style={{
          marginTop: `${TILES.space}px`,
          height: `${chip}px`,
          lineHeight: `${chip}px`,
          borderRadius: `${chip}px`,
          background: resultColor(match, 22),
          fontSize: chip > 19 ? "14px" : "11px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          color: COLORS.text,
        }}
      >
        {match.kills}/{match.deaths}/{match.assists}
      </div>
    </div>
  )
}

export function History({
  data,
  matches,
  style,
  size,
}: {
  data: LeagueOfLegendsData
  matches: LolMatch[]
  style: HistoryStyle
  size: Size
}) {
  const cascade = useItemCascade(matches.length)
  if (style === "icons") {
    const tile = historyTile(size, matches.length)
    return (
      <div
        className={cascade?.className}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${tile.oneLine ? matches.length : TILES.columns[size]}, ${tile.icon}px)`,
          gridAutoRows: `${tile.height}px`,
          // One line is centered; a grid of several keeps its columns at the edges.
          justifyContent: tile.oneLine ? "center" : "space-between",
          columnGap: `${GAP}px`,
          rowGap: `${GAP}px`,
          ...cascade?.style,
        }}
      >
        {matches.map((match, i) => (
          <HistoryTile key={i} data={data} match={match} tile={tile} />
        ))}
      </div>
    )
  }
  return (
    <div
      className={cascade?.className}
      style={{ display: "flex", flexDirection: "column", gap: `${GAP}px`, ...cascade?.style }}
    >
      {matches.map((match, i) => (
        <HistoryRow key={i} data={data} match={match} size={size} />
      ))}
    </div>
  )
}
