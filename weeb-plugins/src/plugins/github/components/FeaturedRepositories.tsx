import React from "react"
import { FaCodeBranch, FaExclamationCircle, FaStar } from "react-icons/fa"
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
import { LanguageDot, RepoName } from "./rows"
import { ExternalLink } from "../../../utils/external-link"

interface FeaturedRepositoriesProps {
  data: GithubData["featuredRepositories"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

/** Padding, name, two lines of description, numbers, padding, and the border. */
export const FEATURED_CARD_HEIGHT = 12 + 22 + 6 + 36 + 8 + 18 + 12 + 2
export const FEATURED_CARD_GAP = 12
/** Two or four fill rows of two; any other number rows of three. */
export const featuredColumns = (count: number, size: "half" | "full"): number =>
  size === "half" || count === 1 ? 1 : count === 2 || count === 4 ? 2 : 3

/** Drawn as the pinned repositories of a profile, which is what these are. */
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
    <div
      className={withCascade("grid w-full", cascade)}
      style={{
        gridTemplateColumns: `repeat(${featuredColumns(data.length, size)}, minmax(0, 1fr))`,
        gap: FEATURED_CARD_GAP,
        marginTop: 4,
        ...cascade?.style,
      }}
    >
      {data.map((repo, index) => (
        <ExternalLink
          key={index}
          href={repo.url}
          className="flex flex-col min-w-0 rounded-lg border border-solid border-default-border"
          style={{ height: FEATURED_CARD_HEIGHT, padding: "12px 14px", boxSizing: "border-box" }}
        >
          <span className="truncate font-semibold text-default-text" style={{ fontSize: 15, lineHeight: "22px" }}>
            <RepoName name={repo.nameWithOwner} />
          </span>
          <span
            className="text-default-muted line-clamp-2"
            style={{ fontSize: 13, lineHeight: "18px", height: 36, marginTop: 6 }}
          >
            {repo.description}
          </span>
          <span
            className="flex items-center gap-3.5 whitespace-nowrap overflow-hidden text-default-text"
            style={{ fontSize: 13, lineHeight: "18px", marginTop: 8 }}
          >
            {repo.primaryLanguage && (
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <LanguageDot language={repo.primaryLanguage} />
                <span className="truncate">{repo.primaryLanguage.name}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 flex-shrink-0">
              <FaStar className="text-yellow-500 fill-yellow-500" size={13} />
              <AnimatedNumber value={abbreviateNumber(repo.stargazerCount)} />
            </span>
            <span className="inline-flex items-center gap-1 flex-shrink-0">
              <FaCodeBranch size={13} />
              <AnimatedNumber value={abbreviateNumber(repo.forkCount)} />
            </span>
            {repo.issuesCount !== undefined && repo.issuesCount > 0 && (
              <span className="inline-flex items-center gap-1 flex-shrink-0">
                <FaExclamationCircle size={13} />
                <AnimatedNumber value={abbreviateNumber(repo.issuesCount)} />
              </span>
            )}
            {repo.license && featuredColumns(data.length, size) < 3 && (
              <span className="truncate text-default-muted">{repo.license.spdxId || repo.license.name}</span>
            )}
          </span>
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
