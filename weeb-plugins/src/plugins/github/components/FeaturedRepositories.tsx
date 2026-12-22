import React from "react"
import { FaCodeBranch, FaExclamationCircle, FaStar } from "react-icons/fa"
import { RiGitPullRequestLine } from "react-icons/ri"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { useItemCascade, withCascade } from "../../../templates/animations"
import type { GridItemProps } from "../../../templates/types"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { ExternalLink } from "../../../utils/external-link"

interface FeaturedRepositoriesProps {
  data: GithubData["featuredRepositories"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultFeaturedRepositories = ({
  data,
  size,
}: {
  data: GithubData["featuredRepositories"]
  size: "half" | "full"
}) => {
  const cascade = useItemCascade(data?.length ?? 0)
  if (!data || data.length === 0) {
    return <div className="text-default-muted text-sm">No featured repositories</div>
  }

  return (
    <div className={withCascade("flex flex-col gap-4", cascade)} style={cascade?.style}>
      {data.map((repo, index) => (
        <ExternalLink
          key={index}
          href={repo.url}
          className="flex items-start gap-3 p-4 rounded-lg border border-default-border h-[120px]"
        >
          <div className="flex-1 min-w-0">
            {/* One line: a chip pushed to a second one drew 30px past the card's fixed 120 */}
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-semibold text-base text-default-text truncate">{repo.nameWithOwner}</span>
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
              {repo.license && size !== "half" && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-default-muted/10 text-default-muted border border-default-border/50 flex-shrink-0">
                  {repo.license.spdxId || repo.license.name}
                </span>
              )}
            </div>
            {repo.description && (
              <p className="text-sm text-default-muted mb-2 line-clamp-2 leading-relaxed">{repo.description}</p>
            )}
            <div className="flex items-center gap-4 flex-wrap text-sm text-default-muted">
              <div className="flex items-center gap-1.5">
                <FaStar className="text-yellow-500 fill-yellow-500" size={14} />
                <span className="font-medium">
                  <AnimatedNumber value={abbreviateNumber(repo.stargazerCount)} />
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <FaCodeBranch size={14} />
                <span className="font-medium">
                  <AnimatedNumber value={abbreviateNumber(repo.forkCount)} />
                </span>
              </div>
              {repo.issuesCount !== undefined && (
                <div className="flex items-center gap-1.5">
                  <FaExclamationCircle size={14} />
                  <span className="font-medium">
                    <AnimatedNumber value={abbreviateNumber(repo.issuesCount)} />
                  </span>
                </div>
              )}
              {repo.pullRequestsCount !== undefined && (
                <div className="flex items-center gap-1.5">
                  <RiGitPullRequestLine size={14} />
                  <span className="font-medium">
                    <AnimatedNumber value={abbreviateNumber(repo.pullRequestsCount)} />
                  </span>
                </div>
              )}
              {repo.createdAt && (
                <div className="text-xs text-default-muted/70">
                  Created {new Date(repo.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short" })}
                </div>
              )}
            </div>
          </div>
        </ExternalLink>
      ))}
    </div>
  )
}

export function GithubFeaturedRepositories({
  data,
  config,
  style,
  size,
}: FeaturedRepositoriesProps): React.ReactElement {
  const title = config.featured_repositories_title ?? "Featured Repositories"
  const hideTitle = config.featured_repositories_hide_title ?? false

  if (!data || data.length === 0) {
    return <></>
  }

  // Mostrar todos os repositórios fornecidos (até 20, limitado no fetchGithub)
  const gridData: GridItemProps[] = data.map((repo) => ({
    title: repo.nameWithOwner,
    subtitle: repo.description || undefined,
    value: `⭐ ${abbreviateNumber(repo.stargazerCount)} 🍴 ${abbreviateNumber(repo.forkCount)}`,
  }))

  return (
    <section id="github-featured-repositories">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaStar />} />}
            <DefaultFeaturedRepositories data={data} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "featured_repositories",
                size,
              })}
            />
            <TerminalGrid data={gridData} rightText="Repository" centerText="Description" leftText="Stats" />
          </>
        }
      />
    </section>
  )
}
