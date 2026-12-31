/** The rank: a banner over a champion's art, the emblem alone, or both queues side by side. */

import React from "react"
import { GiFlame, GiSwordsEmblem } from "react-icons/gi"
import { useItemCascade } from "../../../templates/animations"
import { artKey } from "../art-keys"
import { GAP, QUEUES, rankedHeight } from "../layout"
import type { ResolvedOptions, Size } from "../options"
import { QUEUE_LABEL, ROLE_LABEL, hasLpBar, lpText, queueName, tierName, winRateOf } from "../terminal-lines"
import type { LeagueOfLegendsData, LolRank } from "../types"
import { FORM_LENGTH, rankIn, rankedView, type RankedView } from "../views"
import {
  Bar,
  COLORS,
  LOSS_FILL,
  PANEL,
  Panel,
  Pill,
  TIER_COLORS,
  WIN_FILL,
  ellipsis,
  onSurface,
  picture,
  tierPanel,
  useMotion,
} from "./common"

interface Props {
  data: LeagueOfLegendsData
  options: ResolvedOptions
  size: Size
}

/** The banner's own color, set on its panel: the veil and the halo follow the rank's. */
const BANNER = "var(--lol-zoomel)"
/** Keeps text over the art legible: a soft edge of the panel's own color. */
const HALO = `0 0 6px ${BANNER}, 0 0 10px ${BANNER}`

const tierColor = (rank: LolRank | null): string => (rank ? TIER_COLORS[rank.tier] : "var(--default-color-highlight)")

/** A rank's block: its color, lit where the emblem is. */
const glow = (rank: LolRank | null, at: string, reach: number): string =>
  rank
    ? `radial-gradient(circle at ${at}, color-mix(in srgb, ${tierColor(rank)} 30%, transparent), transparent ${reach}%), ${tierPanel(rank.tier)}`
    : PANEL

function Emblem({
  data,
  rank,
  size,
  style,
}: {
  data: LeagueOfLegendsData
  rank: LolRank | null
  size: number
  style?: React.CSSProperties
}) {
  const float = useMotion("lol-float")
  const src = rank ? data.emblems[rank.tier] : undefined
  return (
    <div
      className={float}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
    >
      {src ? (
        <img
          src={src}
          alt={`${tierName(rank)} emblem`}
          width={size}
          height={size}
          style={{ display: "block", width: `${size}px`, height: `${size}px`, maxWidth: "none" }}
        />
      ) : (
        // No rank, no emblem: a medallion of the same size keeps the panel whole.
        <span
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: `${Math.round(size * 0.74)}px`,
            height: `${Math.round(size * 0.74)}px`,
            borderRadius: "50%",
            // Without a rank the theme's color is the shield's only, not a fill behind it.
            background: rank
              ? `radial-gradient(circle, color-mix(in srgb, ${tierColor(rank)} 30%, var(--default-color-surface)), var(--default-color-surface))`
              : "var(--default-color-surface)",
            color: tierColor(rank),
            fontSize: `${Math.round(size * 0.46)}px`,
          }}
        >
          <GiSwordsEmblem />
        </span>
      )}
    </div>
  )
}

function Tier({ rank, font, line, halo }: { rank: LolRank | null; font: number; line: number; halo?: boolean }) {
  return (
    <div
      style={{
        ...ellipsis,
        height: `${line}px`,
        lineHeight: `${line}px`,
        fontSize: `${font}px`,
        fontWeight: 700,
        color: COLORS.text,
        textShadow: halo ? HALO : undefined,
      }}
    >
      {tierName(rank)}
    </div>
  )
}

function Avatar({ src, size }: { src: string | null; size: number }) {
  if (!src) return null
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ display: "block", width: `${size}px`, height: `${size}px`, borderRadius: "50%", flexShrink: 0 }}
    />
  )
}

function Name({
  data,
  font,
  line,
  avatar,
  halo,
}: {
  data: LeagueOfLegendsData
  font: number
  line: number
  avatar?: number
  halo?: boolean
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", height: `${line}px`, minWidth: 0 }}>
      {avatar && <Avatar src={data.profileIcon} size={avatar} />}
      <span
        style={{
          ...ellipsis,
          minWidth: 0,
          lineHeight: `${line}px`,
          fontSize: `${font}px`,
          fontWeight: 600,
          color: COLORS.muted,
          textShadow: halo ? HALO : undefined,
        }}
      >
        {data.riotId.name}#{data.riotId.tag}
      </span>
    </div>
  )
}

function Lp({ rank, font, line, halo }: { rank: LolRank | null; font: number; line: number; halo?: boolean }) {
  const text: React.CSSProperties = {
    lineHeight: `${line}px`,
    fontSize: `${font}px`,
    fontWeight: 700,
    color: COLORS.text,
    whiteSpace: "nowrap",
    textShadow: halo ? HALO : undefined,
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px", height: `${line}px` }}>
      {!rank ? (
        <span style={{ ...text, ...ellipsis, color: COLORS.muted }}>No rank this split</span>
      ) : hasLpBar(rank) ? (
        <>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Bar share={rank.lp / 100} color={tierColor(rank)} height={Math.min(18, line - 6)} />
          </div>
          <span style={text}>{lpText(rank.lp)}</span>
        </>
      ) : (
        // Master and above: no divisions to fill, the points are the number.
        <span style={{ ...text, fontSize: `${font + 6}px`, color: onSurface(tierColor(rank), 50) }}>
          {lpText(rank.lp)}
        </span>
      )}
    </div>
  )
}

/** Without a rank, what the last games shown say; `form` is empty when there are none. */
const unrankedRecord = (form: boolean[]): string => {
  const wins = form.filter(Boolean).length
  return form.length > 0 ? `${wins}W ${form.length - wins}L recently` : "Placements pending"
}

interface RecordProps {
  rank: LolRank | null
  form?: boolean[]
  font: number
  line: number
  halo?: boolean
}

function Record({ rank, form = [], font, line, halo }: RecordProps) {
  return (
    <div
      style={{
        display: "flex",
        gap: `${Math.round(font * 0.6)}px`,
        height: `${line}px`,
        lineHeight: `${line}px`,
        fontSize: `${font}px`,
        fontWeight: 700,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textShadow: halo ? HALO : undefined,
      }}
    >
      {rank ? (
        <>
          <span style={{ color: COLORS.win }}>{rank.wins} W</span>
          <span style={{ color: COLORS.loss }}>{rank.losses} L</span>
          <span style={{ color: COLORS.text }}>{winRateOf(rank)}%</span>
        </>
      ) : (
        <span style={{ ...ellipsis, color: COLORS.text }}>{unrankedRecord(form)}</span>
      )}
    </div>
  )
}

/** The latest results, oldest first; games not played yet stay as empty places. */
function Form({ view, dot, gap, columns }: { view: RankedView; dot: number; gap: number; columns?: number }) {
  const cascade = useItemCascade(FORM_LENGTH)
  const places = Array.from({ length: FORM_LENGTH }, (_, i) => view.form[i])
  return (
    <div
      className={cascade?.className}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${columns ?? FORM_LENGTH}, ${dot}px)`,
        gridAutoRows: `${dot}px`,
        gap: `${gap}px`,
        ...cascade?.style,
      }}
    >
      {places.map((win, i) => (
        <span
          key={i}
          aria-label={win === undefined ? "No game" : win ? "Victory" : "Defeat"}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "50%",
            background: win === undefined ? COLORS.track : win ? WIN_FILL : LOSS_FILL,
            color: "#ffffff",
          }}
        >
          {win !== undefined && (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width={dot * 0.56}
              height={dot * 0.56}
              viewBox="0 0 10 10"
              aria-hidden="true"
            >
              <path
                d={win ? "M1.5 5.2 4 7.6 8.5 2.6" : "M2.4 2.4 7.6 7.6 M7.6 2.4 2.4 7.6"}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      ))}
    </div>
  )
}

interface PillsProps {
  data: LeagueOfLegendsData
  options: ResolvedOptions
  view: RankedView
  size?: number
}

function Pills({ data, options, view, size = 13 }: PillsProps) {
  return (
    <>
      {options.ranked.showLevel && data.level !== null && <Pill size={size}>Level {data.level}</Pill>}
      <Pill size={size}>{queueName(view)}</Pill>
      {view.role && <Pill size={size}>{ROLE_LABEL[view.role]}</Pill>}
      {view.rank?.hotStreak && (
        <Pill size={size} background={LOSS_FILL} color="#ffffff">
          <GiFlame aria-label="Hot streak" />
          Hot
        </Pill>
      )}
    </>
  )
}

/** A champion's splash. */
function Splash({ data, style }: { data: LeagueOfLegendsData; style: React.CSSProperties }) {
  const zoom = useMotion("lol-zoom")
  const champion = data.rankedChampion
  if (!champion || !data.images[artKey("centered", champion.id)]) return null
  return (
    <div
      className={zoom}
      role="img"
      aria-label={champion.name}
      style={{ position: "absolute", background: `${picture("centered", champion.id)} center 22% / cover`, ...style }}
    />
  )
}

/** Without art (no champion, or it did not load) a ranked banner is a gradient in the rank's color. */
const bannerColor = (data: LeagueOfLegendsData, rank: LolRank | null): string =>
  !rank || (data.rankedChampion && data.images[artKey("centered", data.rankedChampion.id)])
    ? BANNER
    : `linear-gradient(120deg, ${BANNER} 40%, color-mix(in srgb, ${tierColor(rank)} 34%, var(--default-color-surface)))`

const bannerVars = (rank: LolRank | null) => ({ "--lol-zoomel": tierPanel(rank?.tier) }) as React.CSSProperties

const fade = (direction: string, stops: string): React.CSSProperties => ({
  position: "absolute",
  inset: 0,
  background: `linear-gradient(${direction}, ${stops})`,
})

const soft = (share: number): string => `color-mix(in srgb, ${BANNER} ${share}%, transparent)`

function BannerFull({ data, options, size }: Props) {
  const view = rankedView(data, options)
  const height = rankedHeight("banner", size, options.ranked.showForm)
  const emblem = options.ranked.showForm ? 232 : 216
  return (
    <Panel height={height} radius={26} color={bannerColor(data, view.rank)} style={bannerVars(view.rank)}>
      <Splash data={data} style={{ top: 0, bottom: 0, left: "330px", right: 0 }} />
      <div style={fade("90deg", `${BANNER} 46%, ${soft(90)} 60%, ${soft(55)} 72%, transparent 90%`)} />
      <Emblem
        data={data}
        rank={view.rank}
        size={emblem}
        style={{ position: "absolute", left: "20px", top: `${(height - emblem) / 2}px` }}
      />
      <div
        style={{
          position: "absolute",
          left: "268px",
          top: 0,
          bottom: 0,
          width: "380px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "6px",
        }}
      >
        <div style={{ display: "flex", gap: "8px", height: "30px", alignItems: "center" }}>
          <Pills data={data} options={options} view={view} size={15} />
        </div>
        <Tier rank={view.rank} font={46} line={54} halo />
        <Name data={data} font={20} line={28} halo />
        <div style={{ width: "340px" }}>
          <Lp rank={view.rank} font={22} line={26} halo />
        </div>
        <Record rank={view.rank} form={view.form} font={24} line={32} halo />
        {options.ranked.showForm && <Form view={view} dot={27} gap={8} />}
      </div>
    </Panel>
  )
}

function BannerHalf({ data, options, size }: Props) {
  const view = rankedView(data, options)
  return (
    <Panel
      height={rankedHeight("banner", size, options.ranked.showForm)}
      radius={26}
      color={bannerColor(data, view.rank)}
      style={bannerVars(view.rank)}
    >
      <Splash data={data} style={{ top: 0, height: "232px", left: 0, right: 0 }} />
      {/* Past the art's edge, which would show as a line where the card is scaled. */}
      <div
        style={{ ...fade("180deg", `transparent 30%, ${soft(62)} 62%, ${BANNER} 92%, ${BANNER}`), height: "234px" }}
      />
      <div style={{ position: "absolute", left: "14px", right: "14px", top: "14px", display: "flex", gap: "6px" }}>
        <Pills data={data} options={options} view={view} />
      </div>
      <Emblem data={data} rank={view.rank} size={136} style={{ position: "absolute", left: "8px", top: "116px" }} />
      <div
        style={{
          position: "absolute",
          left: "148px",
          right: "16px",
          top: "150px",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        <Tier rank={view.rank} font={31} line={38} halo />
        <Name data={data} font={15} line={22} halo />
        <Lp rank={view.rank} font={16} line={22} halo />
      </div>
      <div style={{ position: "absolute", left: "18px", right: "16px", top: "254px" }}>
        <Record rank={view.rank} form={view.form} font={21} line={30} />
      </div>
      {options.ranked.showForm && (
        <div style={{ position: "absolute", left: "16px", top: "296px" }}>
          <Form view={view} dot={27} gap={10.7} />
        </div>
      )}
    </Panel>
  )
}

function EmblemOnly({ data, options, size }: Props) {
  const view = rankedView(data, options)
  const height = rankedHeight("emblem", size, options.ranked.showForm)
  const color = glow(view.rank, size === "full" ? "12% 50%" : "16% 28%", 46)
  if (size === "full") {
    return (
      <Panel height={height} radius={26} color={color}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", height: "100%", padding: "0 18px 0 14px" }}>
          <Emblem data={data} rank={view.rank} size={152} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
            <Tier rank={view.rank} font={36} line={44} />
            <Name data={data} font={17} line={28} avatar={26} />
            <Lp rank={view.rank} font={18} line={24} />
            <Record rank={view.rank} form={view.form} font={20} line={28} />
          </div>
          <div
            style={{
              width: "220px",
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "flex-end",
                alignContent: "flex-end",
                gap: "6px",
                maxHeight: "56px",
                overflow: "hidden",
              }}
            >
              <Pills data={data} options={options} view={view} />
            </div>
            {options.ranked.showForm && <Form view={view} dot={30} gap={8} columns={5} />}
          </div>
        </div>
      </Panel>
    )
  }
  return (
    <Panel height={height} radius={24} color={color}>
      <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "6px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", height: "116px" }}>
          <Emblem data={data} rank={view.rank} size={114} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "6px" }}>
            <Tier rank={view.rank} font={29} line={36} />
            <Name data={data} font={15} line={26} avatar={24} />
            <div style={{ display: "flex", gap: "5px", height: "24px", overflow: "hidden" }}>
              <Pills data={data} options={options} view={view} size={12} />
            </div>
          </div>
        </div>
        <Lp rank={view.rank} font={17} line={24} />
        <Record rank={view.rank} form={view.form} font={20} line={28} />
        {options.ranked.showForm && <Form view={view} dot={27} gap={10.7} />}
      </div>
    </Panel>
  )
}

function QueueBox({
  data,
  rank,
  queue,
  size,
}: {
  data: LeagueOfLegendsData
  rank: LolRank | null
  queue: "solo" | "flex"
  size: Size
}) {
  const color = glow(rank, size === "full" ? "18% 50%" : "50% 30%", 55)
  const details = rank ? `${winRateOf(rank)}% · ${rank.wins}W ${rank.losses}L` : null
  const small: React.CSSProperties = {
    ...ellipsis,
    height: "22px",
    lineHeight: "22px",
    fontSize: "14px",
    fontWeight: 600,
    color: COLORS.muted,
  }
  if (size === "full") {
    return (
      <Panel height={QUEUES.box.full} color={color}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", height: "100%", padding: "0 16px 0 8px" }}>
          <Emblem data={data} rank={rank} size={138} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
            <div>
              <Pill>{QUEUE_LABEL[queue]}</Pill>
            </div>
            <Tier rank={rank} font={28} line={36} />
            <Lp rank={rank} font={15} line={22} />
            {details && <div style={small}>{details}</div>}
          </div>
        </div>
      </Panel>
    )
  }
  return (
    <Panel height={QUEUES.box.half} color={color}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "6px",
          padding: "12px 12px 0",
          // One line shorter without a rank: kept in the middle.
          ...(rank ? null : { height: "100%", boxSizing: "border-box", justifyContent: "center", paddingTop: 0 }),
        }}
      >
        <Pill>{QUEUE_LABEL[queue]}</Pill>
        <Emblem data={data} rank={rank} size={112} />
        <Tier rank={rank} font={22} line={30} />
        <div style={{ alignSelf: "stretch", display: "flex", justifyContent: "center" }}>
          {rank && hasLpBar(rank) ? (
            <div style={{ alignSelf: "center", width: "100%" }}>
              <Bar share={rank.lp / 100} color={tierColor(rank)} height={12} />
            </div>
          ) : (
            <div style={{ height: "12px" }} />
          )}
        </div>
        <div style={{ ...small, fontSize: rank ? "16px" : "13px", color: COLORS.text }}>
          {rank ? lpText(rank.lp) : "No rank this split"}
        </div>
        {details && <div style={{ ...small, maxWidth: "100%" }}>{details}</div>}
      </div>
    </Panel>
  )
}

function Queues({ data, options, size }: Props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: `${GAP}px` }}>
      <Panel height={QUEUES.header} radius={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            height: "100%",
            padding: "0 6px 0 8px",
          }}
        >
          <Name data={data} font={16} line={28} avatar={26} />
          {options.ranked.showLevel && data.level !== null && <Pill>Level {data.level}</Pill>}
        </div>
      </Panel>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: `${GAP}px` }}>
        {(["solo", "flex"] as const).map((queue) => (
          <QueueBox key={queue} queue={queue} rank={rankIn(data.ranks, queue)} data={data} size={size} />
        ))}
      </div>
    </div>
  )
}

export function Ranked(props: Props): React.ReactElement {
  if (props.options.ranked.style === "queues") return <Queues {...props} />
  if (props.options.ranked.style === "emblem") return <EmblemOnly {...props} />
  return props.size === "full" ? <BannerFull {...props} /> : <BannerHalf {...props} />
}
