import React from "react"
import { RiStarFill } from "react-icons/ri"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { BigStats } from "../../../templates/Default/BigStats"
import { CountBars } from "../../../templates/CountBars"
import { More } from "./rows"
import type { GithubConfig, GithubData } from "../types"

/** The component lists at most this many repositories. */
export const STARGAZERS_MAX = 10

/** The total is in the section's title; here, where the stars are. */
const DefaultStargazers = ({
  data,
  size,
  showTotal,
}: {
  data: NonNullable<GithubData["stargazers"]>
  size: "half" | "full"
  showTotal: boolean
}) => {
  const repositories = data.repositories.slice(0, STARGAZERS_MAX)
  return (
    <div className="flex flex-col w-full" style={{ marginTop: 4 }}>
      {showTotal && (
        <div style={{ marginBottom: 10 }}>
          <BigStats
            items={[
              { value: abbreviateNumber(data.totalCount), label: `${nounFor(data.totalCount, "star")} received` },
            ]}
          />
        </div>
      )}
      <CountBars
        items={repositories.map((repo) => ({ name: repo.name, count: repo.stargazerCount }))}
        style="default"
        size={size}
        format={abbreviateNumber}
      />
      {data.repositories.length > STARGAZERS_MAX && (
        <More>
          +{data.repositories.length - STARGAZERS_MAX} more{" "}
          {nounFor(data.repositories.length - STARGAZERS_MAX, "repository", "repositories")}
        </More>
      )}
    </div>
  )
}

const TerminalStargazers = ({ data }: { data: NonNullable<GithubData["stargazers"]> }) => {
  const maxRepos = 10
  const reposToShow = data.repositories.slice(0, maxRepos)

  const gridData = [
    {
      title: "Total Stars",
      value: abbreviateNumber(data.totalCount),
    },
    ...reposToShow.map((repo) => ({
      title: repo.name,
      value: `⭐ ${abbreviateNumber(repo.stargazerCount)}`,
    })),
  ]

  return (
    <>
      <TerminalGrid data={gridData} rightText="Repository" leftText="Stars" />
      {data.repositories.length > maxRepos && (
        <div className="text-terminal-muted text-sm text-center mt-2">+{data.repositories.length - maxRepos} more</div>
      )}
    </>
  )
}

/** The total is on the card once: in the title, or over the list when no title says it. */
export const showsStarTotal = (config: GithubConfig): boolean =>
  Boolean(config.stargazers_hide_title) || !(config.stargazers_title ?? "<qnt>").includes("<qnt>")

interface StargazersProps {
  data: GithubData["stargazers"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

export function GithubStargazers({ data, config, style, size }: StargazersProps): React.ReactElement {
  if (!data || data.totalCount === 0) {
    return <></>
  }

  const title = (config.stargazers_title ?? "<qnt> Stars Received").replace("<qnt>", abbreviateNumber(data.totalCount))
  const hideTitle = config.stargazers_hide_title ?? false

  return (
    <section id="github-stargazers">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<RiStarFill />} />}
            <DefaultStargazers data={data} size={size} showTotal={showsStarTotal(config)} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "stargazers",
                size,
              })}
            />
            <TerminalStargazers data={data} />
          </>
        }
      />
    </section>
  )
}
