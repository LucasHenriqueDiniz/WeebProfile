import React from "react"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { useAnimations, useItemCascade, withCascade } from "../../../templates/animations"
import { nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubRepoConfig, GithubRepoData } from "../types"
import { ScaledBox } from "./ScaledBox"
import { HlFillGradient } from "./StarGraph"
import { Card, Delta, HL, LangDot, MetaItems, computeStarDelta, formatCount, starCoords } from "./redesign"
import { ExternalLink } from "../../../utils/external-link"

interface OverviewProps {
  config: GithubRepoConfig
  data: GithubRepoData
  style?: "default" | "terminal"
  size?: "half" | "full"
}

// "overview": card único - identidade + meta row + número gigante de stars + área de
// crescimento full-bleed no rodapé. Alternativa compacta a empilhar várias seções.
function DefaultOverview({ data }: { data: GithubRepoData }): React.ReactElement {
  const gradientId = React.useId()
  const delta = computeStarDelta(data.starHistory)
  const hasChart = data.starHistory.length >= 2
  const W = 415
  const H = 92
  const coords = hasChart ? starCoords(data.starHistory, W, H, 0.12) : []
  const line = hasChart ? `M ${coords.map((c) => `${c.x},${c.y}`).join(" L ")}` : ""
  const animations = useAnimations()
  // Name, description, meta row.
  const cascade = useItemCascade(data.description ? 3 : 2)
  const forks = <AnimatedNumber value={formatCount(data.forkCount)} />
  const issues = <AnimatedNumber value={formatCount(data.openIssuesCount)} />

  return (
    <Card className="flex flex-col">
      <div className={withCascade("px-[18px] pb-2.5 pt-4", cascade)} style={cascade?.style}>
        <div className="truncate text-[19px] font-semibold tracking-[-0.02em] text-default-text">
          <span className="font-normal text-default-muted">{data.owner.login} /</span> {data.name}
        </div>
        {data.description && (
          <div className="mt-1 truncate text-xs leading-normal text-default-muted">{data.description}</div>
        )}
        <MetaItems
          className="mt-2.5"
          items={[
            data.primaryLanguage && (
              <>
                <LangDot color={data.primaryLanguage.color} />
                {data.primaryLanguage.name}
              </>
            ),
            <span key="forks">
              <b className="font-semibold text-default-text">{forks}</b> {nounFor(data.forkCount, "fork")}
            </span>,
            <span key="issues">
              <b className="font-semibold text-default-text">{issues}</b> {nounFor(data.openIssuesCount, "issue")}
            </span>,
            data.licenseInfo?.spdxId,
          ]}
        />
      </div>
      <div className="flex items-baseline justify-between px-[18px]">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold leading-none tracking-[-0.02em] text-default-text">
            <AnimatedNumber value={formatCount(data.stargazerCount)} />
          </span>
          <span className="text-xs text-default-muted">{nounFor(data.stargazerCount, "star")}</span>
        </div>
        <Delta delta={delta} />
      </div>
      {hasChart && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className={animations ? "mt-1.5 w-full weeb-bar" : "mt-1.5 w-full"}
          style={{ height: H }}
          aria-hidden="true"
        >
          <HlFillGradient id={gradientId} strength={0.2} />
          <path d={`${line} L ${W},${H} L 0,${H} Z`} fill={`url(#${gradientId})`} />
          <path d={line} fill="none" stroke={HL} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </Card>
  )
}

export function Overview({ config, data, style = "default", size = "half" }: OverviewProps): React.ReactElement {
  // The terminal row: name, stars, forks, issues.
  const cascade = useItemCascade(4)
  if (!config.enabled || !data) return <></>

  return (
    <section id="github-repo-overview">
      <ScaledBox size={config.content_size}>
        <RenderBasedOnStyle
          style={style}
          defaultComponent={
            <ExternalLink href={data.url} className="block">
              <DefaultOverview data={data} />
            </ExternalLink>
          }
          terminalComponent={
            <>
              <TerminalCommand command={getPseudoCommands({ plugin: "github_repo", section: "overview", size })} />
              <ExternalLink
                href={data.url}
                className={withCascade(
                  "flex items-center gap-4 mx-1 my-1 text-sm leading-5 whitespace-nowrap overflow-hidden",
                  cascade
                )}
                // One line: a long name gives way with a "…", the numbers stay.
                style={{ height: 20, ...cascade?.style }}
              >
                <span className="text-terminal-highlight font-bold truncate min-w-0">{data.nameWithOwner}</span>
                <span className="text-terminal-muted flex-shrink-0">
                  ★ <AnimatedNumber value={data.stargazerCount} />
                </span>
                <span className="text-terminal-muted flex-shrink-0">
                  ⑂ <AnimatedNumber value={data.forkCount} />
                </span>
                <span className="text-terminal-muted flex-shrink-0">
                  issues <AnimatedNumber value={data.openIssuesCount} />
                </span>
              </ExternalLink>
            </>
          }
        />
      </ScaledBox>
    </section>
  )
}
