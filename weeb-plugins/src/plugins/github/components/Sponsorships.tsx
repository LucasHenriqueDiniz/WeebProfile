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

interface SponsorshipsProps {
  data: GithubData["sponsorships"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultSponsorships = ({
  data,
  max,
  size,
}: {
  data: GithubData["sponsorships"]
  max: number
  size: "half" | "full"
}) => {
  if (!data || data.nodes.length === 0) {
    return (
      <div className="flex items-center gap-2 text-default-muted text-sm py-4">
        <FaFrown className="w-4 h-4" />
        <span>Nenhum sponsorship</span>
      </div>
    )
  }

  return (
    <div style={{ marginTop: 4 }}>
      <Rows columns={peopleColumns(size)}>
        {data.nodes.slice(0, max).map((sponsorship, index) => (
          <PersonRow
            key={index}
            avatarUrl={sponsorship.sponsorable.avatarUrl}
            login={sponsorship.sponsorable.login}
            name={sponsorship.sponsorable.name}
            detail={sponsorship.tier && `$${sponsorship.tier.monthlyPriceInDollars} a month`}
          />
        ))}
      </Rows>
      {data.totalCount > max && <More>+{data.totalCount - max} more</More>}
    </div>
  )
}

export function GithubSponsorships({ data, config, style, size }: SponsorshipsProps): React.ReactElement {
  const title = config.sponsorships_title ?? "Sponsorships"
  const hideTitle = config.sponsorships_hide_title ?? false
  const max = config.sponsorships_max ?? 10

  const isEmpty = !data || data.nodes.length === 0

  const sponsorships = isEmpty ? [] : data.nodes.slice(0, max)

  const gridData: GridItemProps[] = sponsorships.map((sponsorship) => ({
    title: sponsorship.sponsorable.name || sponsorship.sponsorable.login,
    subtitle: sponsorship.tier?.name || "No tier",
    value: sponsorship.tier ? `$${sponsorship.tier.monthlyPriceInDollars}/mo` : "",
  }))

  return (
    <section id="github-sponsorships">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
            <DefaultSponsorships data={data} max={max} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "sponsorships",
                size,
              })}
            />
            {isEmpty ? (
              <div className="text-terminal-muted h-6">😢 Nenhum sponsorship</div>
            ) : (
              <TerminalGrid data={gridData} rightText="Sponsor" centerText="Tier" leftText="Amount" />
            )}
          </>
        }
      />
    </section>
  )
}
