import React from "react"
import { FaCodeBranch, FaStar } from "react-icons/fa"
import { RiGitRepositoryLine } from "react-icons/ri"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { ExternalLink } from "../../../utils/external-link"

const DefaultTopRepositories = ({
  data,
  maxRepos,
  previewMode,
}: {
  data: NonNullable<GithubData["topRepositories"]>
  maxRepos: number
  previewMode?: boolean
}) => {
  const reposToShow = data.slice(0, maxRepos)
  const cascade = useItemCascade(reposToShow.length)

  return (
    <div className="github-top-repositories">
      <div className={withCascade("flex flex-col gap-4", cascade)} style={cascade?.style}>
        {reposToShow.map((repo, index) => (
          <ExternalLink
            key={index}
            href={repo.url}
            className={
              previewMode
                ? "flex items-start gap-3 p-4 rounded-lg border border-default-border h-[120px] opacity-75"
                : "flex items-start gap-3 p-4 rounded-lg border border-default-border h-[120px] cursor-pointer hover:bg-muted/50 transition-colors"
            }
          >
            <div className="flex-1 min-w-0">
              {/* One line: a chip pushed to a second one drew 30px past the card's fixed 120 */}
              <div className="flex items-center gap-2 mb-1.5">
                <span className="font-semibold text-base text-default-text truncate">
                  {repo.nameWithOwner || repo.name}
                </span>
                {repo.primaryLanguage && (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0"
                    style={{
                      backgroundColor: `${repo.primaryLanguage.color}15`,
                      color: repo.primaryLanguage.color,
                      border: `1px solid ${repo.primaryLanguage.color}30`,
                    }}
                  >
                    {repo.primaryLanguage.name}
                  </span>
                )}
              </div>
              {repo.description && (
                <p className="text-sm text-default-muted line-clamp-2 mb-2 leading-relaxed">{repo.description}</p>
              )}
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1.5 text-default-muted">
                  <FaStar className="text-yellow-500 fill-yellow-500" size={14} />
                  <span className="text-sm font-medium">
                    <AnimatedNumber value={abbreviateNumber(repo.stargazerCount)} />
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-default-muted">
                  <FaCodeBranch size={14} />
                  <span className="text-sm font-medium">
                    <AnimatedNumber value={abbreviateNumber(repo.forkCount)} />
                  </span>
                </div>
              </div>
            </div>
          </ExternalLink>
        ))}
      </div>
      {data.length > maxRepos && (
        <div className="mt-3 text-center text-sm text-default-muted">
          +{data.length - maxRepos} more {data.length - maxRepos === 1 ? "repository" : "repositories"}
        </div>
      )}
    </div>
  )
}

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
            <DefaultTopRepositories data={data} maxRepos={maxRepos} />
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
