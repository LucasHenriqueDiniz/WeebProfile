import React from "react"
import { FaFrown, FaHeart } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import type { GridItemProps } from "../../../templates/types"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { More, peopleColumns, PersonRow, Rows } from "./rows"

interface SponsorsProps {
  data: GithubData["sponsors"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultSponsors = ({ data, max, size }: { data: GithubData["sponsors"]; max: number; size: "half" | "full" }) => {
  if (!data || data.nodes.length === 0) {
    return (
      <div className="flex items-center gap-2 text-default-muted text-sm py-4">
        <FaFrown className="w-4 h-4" />
        <span>Nenhum sponsor</span>
      </div>
    )
  }

  return (
    <div style={{ marginTop: 4 }}>
      <Rows columns={peopleColumns(size)}>
        {data.nodes.slice(0, max).map((sponsor, index) => (
          <PersonRow
            key={index}
            avatarUrl={sponsor.avatarUrl}
            login={sponsor.login}
            name={sponsor.name}
            detail={sponsor.tier && `$${sponsor.tier.monthlyPriceInDollars} a month`}
          />
        ))}
      </Rows>
      {data.totalCount > max && <More>+{data.totalCount - max} more</More>}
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
            <DefaultSponsors data={data} max={max} size={size} />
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
