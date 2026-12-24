import React from "react"
import { FaCodeBranch } from "react-icons/fa"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import type { GridItemProps } from "../../../templates/types"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { abbreviateNumber } from "../../../utils/number"
import type { GithubConfig, GithubData } from "../types"
import { peopleColumns, PersonRow, Rows } from "./rows"

interface RepositoryContributorsProps {
  data: GithubData["repositoryContributors"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultRepositoryContributors = ({
  data,
  max,
  size,
}: {
  data: GithubData["repositoryContributors"]
  max: number
  size: "half" | "full"
}) => {
  if (!data || data.length === 0) {
    return <div className="text-default-muted text-sm">No contributors found</div>
  }
  return (
    <div style={{ marginTop: 4 }}>
      <Rows columns={peopleColumns(size)}>
        {data.slice(0, max).map((contributor, index) => (
          <PersonRow
            key={index}
            avatarUrl={contributor.avatarUrl}
            login={contributor.login}
            name={contributor.name}
            detail={
              <>
                <AnimatedNumber value={abbreviateNumber(contributor.contributions)} />{" "}
                {contributor.contributions === 1 ? "commit" : "commits"}
              </>
            }
          />
        ))}
      </Rows>
    </div>
  )
}

export function GithubRepositoryContributors({
  data,
  config,
  style,
  size,
}: RepositoryContributorsProps): React.ReactElement {
  const title = config.repository_contributors_title ?? "Contributors"
  const hideTitle = config.repository_contributors_hide_title ?? false
  const max = config.repository_contributors_max ?? 10

  if (!data || data.length === 0) {
    return <></>
  }

  const contributors = data.slice(0, max)

  const gridData: GridItemProps[] = contributors.map((contributor) => ({
    title: contributor.name || contributor.login,
    value: String(contributor.contributions),
  }))

  return (
    <section id="github-repository-contributors">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaCodeBranch />} />}
            <DefaultRepositoryContributors data={data} max={max} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "repository_contributors",
                size,
              })}
            />
            <TerminalGrid data={gridData} rightText="Contributor" leftText="Contributions" />
          </>
        }
      />
    </section>
  )
}
