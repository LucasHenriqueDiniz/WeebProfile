import React from "react"
import { RiGitRepositoryLine } from "react-icons/ri"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { More, RepositoryRows } from "./rows"

const DefaultTopRepositories = ({
  data,
  maxRepos,
  size,
}: {
  data: NonNullable<GithubData["topRepositories"]>
  maxRepos: number
  size: "half" | "full"
}) => (
  <div style={{ marginTop: 4 }}>
    <RepositoryRows repositories={data.slice(0, maxRepos)} size={size} />
    {data.length > maxRepos && (
      <More>
        +{data.length - maxRepos} more {data.length - maxRepos === 1 ? "repository" : "repositories"}
      </More>
    )}
  </div>
)

const TerminalTopRepositories = ({
  data,
  maxRepos,
}: {
  data: NonNullable<GithubData["topRepositories"]>
  maxRepos: number
}) => {
  const reposToShow = data.slice(0, maxRepos)

  const gridData = reposToShow.map((repo) => ({
    title: repo.nameWithOwner || repo.name,
    subtitle: repo.description || undefined,
    value: `⭐ ${abbreviateNumber(repo.stargazerCount)} 🍴 ${abbreviateNumber(repo.forkCount)}`,
  }))

  return (
    <>
      <TerminalGrid data={gridData} rightText="Repository" leftText="Stats" />
      {data.length > maxRepos && (
        <div className="text-terminal-muted text-sm text-center mt-2">+{data.length - maxRepos} more</div>
      )}
    </>
  )
}

interface TopRepositoriesProps {
  data: GithubData["topRepositories"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

export function GithubTopRepositories({ data, config, style, size }: TopRepositoriesProps): React.ReactElement {
  if (!data || data.length === 0) {
    return <></>
  }

  const title = (config.top_repositories_title ?? "Top Repositories").replace("<qnt>", abbreviateNumber(data.length))
  const hideTitle = config.top_repositories_hide_title ?? false
  const maxRepos = config.top_repositories_max ?? 10

  return (
    <section id="github-top-repositories">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<RiGitRepositoryLine />} />}
            <DefaultTopRepositories data={data} maxRepos={maxRepos} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "top_repositories",
                size,
              })}
            />
            <TerminalTopRepositories data={data} maxRepos={maxRepos} />
          </>
        }
      />
    </section>
  )
}
