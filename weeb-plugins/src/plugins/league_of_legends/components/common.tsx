/** What every section of the card shares: its frame, colors, pills and pictures. */

import React from "react"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { useAnimations } from "../../../templates/animations"
import { artKey, type ArtKind } from "../art-keys"
import { SECTION_PADDING_X, SECTION_PADDING_Y, TERMINAL_GAP } from "../layout"
import type { Style } from "../options"
import type { LeagueOfLegendsData, LolChampion, Tier } from "../types"

export const ellipsis: React.CSSProperties = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }

/** A color leaning toward the text of the surface, so it reads on a light panel and on a dark one. */
export const onSurface = (color: string, share = 60): string =>
  `color-mix(in srgb, ${color} ${share}%, var(--default-surface-text))`

export const LOSS = "#e5484d"
/** Behind white text, 4.5:1 or more. */
export const WIN_FILL = "#1a7f37"
export const LOSS_FILL = "#c4303a"
export const GOLD = "#ffc94d"
export const GOLD_TEXT = "#2a1a00"

export const TIER_COLORS: Record<Tier, string> = {
  IRON: "#7a6f6a",
  BRONZE: "#a9714b",
  SILVER: "#8c9aa6",
  GOLD: "#c8932b",
  PLATINUM: "#2fa7a0",
  EMERALD: "#1fa865",
  DIAMOND: "#5a8dee",
  MASTER: "#b155d9",
  GRANDMASTER: "#e0495a",
  CHALLENGER: "#28a6d8",
}

const SURFACE = "var(--default-color-surface)"

/** A block with nothing to say by its color: the theme's surface, a step from the page. */
export const PANEL = `color-mix(in srgb, var(--default-surface-text) 7%, ${SURFACE})`
export const panelTinted = (color: string, share = 16): string => `color-mix(in srgb, ${color} ${share}%, ${SURFACE})`
/** A rank's blocks take its color; without a rank they are neutral. */
export const tierPanel = (tier: Tier | undefined): string => (tier ? panelTinted(TIER_COLORS[tier], 17) : PANEL)

/** The colors that tell numbers and lanes apart. Fills and bars; text on them goes through `onSurface`. */
export const HUES = {
  green: "#1fa865",
  red: LOSS,
  blue: "#3b82f6",
  gold: "#d99a1e",
  purple: "#9b5de5",
  teal: "#14a8a0",
  orange: "#f0642f",
  pink: "#e5559b",
} as const

export const COLORS = {
  text: "var(--default-surface-text)",
  // The theme's muted color alone is under 4.5:1 on the tinted panel.
  muted: "color-mix(in srgb, var(--default-surface-muted) 50%, var(--default-surface-text))",
  chip: SURFACE,
  track: "color-mix(in srgb, var(--default-surface-text) 14%, transparent)",
  win: onSurface("var(--default-color-success)"),
  loss: onSurface(LOSS),
} as const

export const TERMINAL = {
  text: "var(--terminal-color-default)",
  muted: "var(--terminal-color-muted)",
  accent: "var(--terminal-color-highlight)",
  label: "var(--terminal-color-warning)",
  win: "var(--terminal-color-success)",
  loss: LOSS,
  track: "color-mix(in srgb, var(--terminal-color-muted) 30%, transparent)",
} as const

/** A class only while animations are on, so a still card's markup never changes. */
export function useMotion(name: string): string | undefined {
  return useAnimations() ? name : undefined
}

interface SectionProps {
  id: string
  style: Style
  title: string
  subtitle?: string
  hideTitle: boolean
  icon: React.ReactElement
  command: string
  /** The CSS variables with the section's pictures. */
  vars?: React.CSSProperties
  children: React.ReactNode
}

export function Section({ id, style, title, subtitle, hideTitle, icon, command, vars, children }: SectionProps) {
  if (style === "terminal") {
    return (
      <section id={id} style={{ padding: `0 ${SECTION_PADDING_X}px ${SECTION_PADDING_Y}px`, ...vars }}>
        <TerminalCommand command={command} />
        <div
          style={{
            marginTop: `${TERMINAL_GAP}px`,
            paddingLeft: "4px",
            fontFamily: "var(--font-family)",
            fontSize: "12.5px",
            color: TERMINAL.text,
          }}
        >
          {children}
        </div>
      </section>
    )
  }
  return (
    <section
      id={id}
      style={{
        padding: `${hideTitle ? SECTION_PADDING_Y : 0}px ${SECTION_PADDING_X}px ${SECTION_PADDING_Y}px`,
        ...vars,
      }}
    >
      {!hideTitle && <DefaultTitle title={title} subtitle={subtitle} icon={icon} />}
      {children}
    </section>
  )
}

/** A rounded block in the theme's color, with the text colors that go on it. */
export function Panel({
  height,
  color = PANEL,
  radius = 22,
  style,
  children,
}: {
  height: number
  color?: string
  radius?: number
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  return (
    <div
      className="default-on-surface"
      style={{
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
        height: `${height}px`,
        borderRadius: `${radius}px`,
        background: color,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

export function Pill({
  children,
  background = COLORS.chip,
  color = COLORS.text,
  size = 13,
}: {
  children: React.ReactNode
  background?: string
  color?: string
  size?: number
}) {
  const height = Math.round(size * 1.9)
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        flexShrink: 0,
        height: `${height}px`,
        lineHeight: `${height}px`,
        padding: `0 ${Math.round(size * 0.75)}px`,
        borderRadius: `${height}px`,
        fontSize: `${size}px`,
        fontWeight: 600,
        whiteSpace: "nowrap",
        background,
        color,
      }}
    >
      {children}
    </span>
  )
}

/** A thick rounded bar filled to `share` (0 to 1). */
export function Bar({
  share,
  color,
  height = 14,
  track = COLORS.track,
}: {
  share: number
  color: string
  height?: number
  track?: string
}) {
  const motion = useMotion("weeb-bar")
  return (
    <div style={{ height: `${height}px`, borderRadius: `${height}px`, background: track, overflow: "hidden" }}>
      <div
        className={motion}
        style={{
          width: `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`,
          height: "100%",
          borderRadius: `${height}px`,
          background: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 70%, #ffffff))`,
        }}
      />
    </div>
  )
}

const variable = (key: string): string => `--lol-${key.replace(/[^a-zA-Z0-9_-]/g, "-")}`

/**
 * A section's pictures as CSS variables on its root: a champion that shows up five times in
 * a history is in the card once.
 */
export function pictureVars(
  data: LeagueOfLegendsData,
  wanted: ReadonlyArray<readonly [ArtKind, string | number]>
): React.CSSProperties {
  return Object.fromEntries(
    wanted.flatMap(([kind, id]) => {
      const src = data.images[artKey(kind, id)]
      return src ? [[variable(artKey(kind, id)), `url("${src}")`]] : []
    })
  ) as React.CSSProperties
}

export const picture = (kind: ArtKind, id: string | number): string => `var(${variable(artKey(kind, id))})`

const BLANK = "linear-gradient(135deg, #4b3f7a, #1b1440)"

/** A champion's square icon; its first letter shows where the picture did not load. */
export function ChampionIcon({
  data,
  champion,
  size,
  radius = 12,
  style,
}: {
  data: LeagueOfLegendsData
  champion: LolChampion
  size: number
  radius?: number
  style?: React.CSSProperties
}) {
  const loaded = Boolean(data.images[artKey("icon", champion.id)])
  return (
    <span
      role="img"
      aria-label={champion.name}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${radius}px`,
        background: loaded ? `${picture("icon", champion.id)} center / cover` : BLANK,
        color: "#ffffff",
        fontSize: `${Math.round(size * 0.5)}px`,
        fontWeight: 700,
        ...style,
      }}
    >
      {loaded ? null : [...champion.name][0]}
    </span>
  )
}

export function ItemIcon({ data, item, size }: { data: LeagueOfLegendsData; item: number; size: number }) {
  const loaded = Boolean(data.images[artKey("item", item)])
  const radius = Math.round(size * 0.24)
  return (
    <span
      style={{
        display: "inline-block",
        flexShrink: 0,
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${radius}px`,
        background: loaded ? `${picture("item", item)} center / cover` : BLANK,
      }}
    />
  )
}

/** A splash behind a card: the loading art, or a gradient for a champion that has none yet. */
export const cardArt = (data: LeagueOfLegendsData, champion: LolChampion): string =>
  data.images[artKey("loading", champion.id)] ? `${picture("loading", champion.id)} center top / cover` : BLANK

export const platePoints = (points: number): string =>
  points >= 1_000_000
    ? `${(points / 1_000_000).toFixed(1)}M`
    : points >= 1_000
      ? `${Math.round(points / 1_000)}K`
      : String(points)

/** "today", "3d ago", "2w ago". */
export function ago(endedAt: number, now = Date.now()): string {
  const days = Math.floor((now - endedAt) / 86_400_000)
  if (days < 1) return "today"
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  if (days < 365) return `${Math.floor(days / 30)}mo ago`
  return `${Math.floor(days / 365)}y ago`
}
