import React from "react"
import { FaFrown, FaHeart } from "react-icons/fa"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { useItemCascade, withCascade } from "../../../templates/animations"
import type { GridItemProps } from "../../../templates/types"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { ImageComponent } from "../../../utils/image"
import type { GithubConfig, GithubData } from "../types"

interface SponsorsProps {
  data: GithubData["sponsors"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultSponsors = ({ data, max }: { data: GithubData["sponsors"]; max: number }) => {
  // The items and the "+N more" line after them.
  const cascade = useItemCascade(data ? Math.min(data.nodes.length, max) + (data.totalCount > max ? 1 : 0) : 0)
  if (!data || data.nodes.length === 0) {
    return (
      <div className="flex items-center gap-2 text-default-muted text-sm py-4">
        <FaFrown className="w-4 h-4" />
        <span>Nenhum sponsor</span>
      </div>
    )
  }

  const sponsors = data.nodes.slice(0, max)

  return (
    <div className={withCascade("flex flex-col gap-2", cascade)} style={cascade?.style}>
      {sponsors.map((sponsor, index) => (
        <div
          key={index}
          className="flex items-center gap-3 p-3 half:gap-2 rounded-lg border border-default-border hover:bg-default-hover transition-colors"
        >
          <ImageComponent
            url64={sponsor.avatarUrl}
            alt={sponsor.login}
            width={40}
            height={40}
            className="w-10 h-10 rounded-full"
          />
          {/* One line each: the row is a fixed 64px. */}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-default-text truncate">{sponsor.name || sponsor.login}</div>
            {sponsor.tier && (
              <div className="text-xs text-default-muted truncate">
                {sponsor.tier.name} • $<AnimatedNumber value={sponsor.tier.monthlyPriceInDollars} />
                /month
              </div>
            )}
          </div>
        </div>
      ))}
      {data.totalCount > max && (
        <div className="mt-2 text-center text-sm text-default-muted">+{data.totalCount - max} more sponsors</div>
      )}
    </div>
  )
}

export function GithubSponsors({ data, config, style, size }: SponsorsProps): React.ReactElement {
  const title = config.sponsors_title ?? "Sponsors"
  const hideTitle = config.sponsors_hide_title ?? false
  const max = config.sponsors_max ?? 10

  const isEmpty = !data || data.nodes.length === 0

  const sponsors = isEmpty ? [] : data.nodes.slice(0, max)

  const gridData: GridItemProps[] = sponsors.map((sponsor) => ({
    title: sponsor.name || sponsor.login,
    subtitle: sponsor.tier?.name || "No tier",
    value: sponsor.tier ? `$${sponsor.tier.monthlyPriceInDollars}/mo` : "",
  }))

  return (
    <section id="github-sponsors">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
            <DefaultSponsors data={data} max={max} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "sponsors",
                size,
              })}
            />
            {isEmpty ? (
              <div className="text-terminal-muted h-6">😢 Nenhum sponsor</div>
            ) : (
              <TerminalGrid data={gridData} rightText="Sponsor" centerText="Tier" leftText="Amount" />
            )}
          </>
        }
      />
    </section>
  )
}
