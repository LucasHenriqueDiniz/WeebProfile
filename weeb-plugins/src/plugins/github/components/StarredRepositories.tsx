import React from "react"
import { RiStarLine } from "react-icons/ri"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { More, RepositoryRows } from "./rows"

const DefaultStarredRepositories = ({
  data,
  maxRepos,
  size,
}: {
  data: NonNullable<GithubData["starredRepositories"]>
  maxRepos: number
  size: "half" | "full"
}) => (
  <div style={{ marginTop: 4 }}>
    <RepositoryRows repositories={data.nodes.slice(0, maxRepos)} size={size} />
    {data.totalCount > maxRepos && <More>+{abbreviateNumber(data.totalCount - maxRepos)} more</More>}
  </div>
)

const TerminalStarredRepositories = ({
  data,
  maxRepos,
}: {
  data: NonNullable<GithubData["starredRepositories"]>
  maxRepos: number
}) => {
  const reposToShow = data.nodes.slice(0, maxRepos)

  const gridData = reposToShow.map((repo) => ({
    title: repo.nameWithOwner || repo.name,
    subtitle: repo.description || undefined,
    value: `⭐ ${abbreviateNumber(repo.stargazerCount)} 🍴 ${abbreviateNumber(repo.forkCount)}`,
  }))

  return (
    <>
      <TerminalGrid data={gridData} rightText="Repository" leftText="Stats" />
      {data.totalCount > maxRepos && (
        <div className="text-terminal-muted text-sm text-center mt-2">+{data.totalCount - maxRepos} more</div>
      )}
    </>
  )
}

interface StarredRepositoriesProps {
  data: GithubData["starredRepositories"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

export function GithubStarredRepositories({ data, config, style, size }: StarredRepositoriesProps): React.ReactElement {
  if (!data || data.totalCount === 0) {
    return <></>
  }

  const title = (config.starred_repositories_title ?? "<qnt> Starred Repositories").replace(
    "<qnt>",
    abbreviateNumber(data.totalCount)
  )
  const hideTitle = config.starred_repositories_hide_title ?? false
  const maxRepos = config.starred_repositories_max ?? 10

  return (
    <section id="github-starred-repositories">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<RiStarLine />} />}
            <DefaultStarredRepositories data={data} maxRepos={maxRepos} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "starred_repositories",
                size,
              })}
            />
            <TerminalStarredRepositories data={data} maxRepos={maxRepos} />
          </>
        }
      />
    </section>
  )
}
